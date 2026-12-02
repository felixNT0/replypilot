import {
    BadRequestException,
    Body,
    Controller,
    Get,
    Headers,
    HttpCode,
    HttpStatus,
    Param,
    Post,
    Query,
    Req,
    UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Request } from "express";
import { CurrentUser } from "../../common/decorators/user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Public } from "../auth/public.decorator";
import { BillingService } from "./billing.service";
import { CreateCheckoutDto } from "./dto/create-checkout.dto";
import { BillingProviderName } from "./providers/payment-provider.interface";

@ApiTags("billing")
@Controller("billing")
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get("plans")
  @ApiBearerAuth()
  @ApiOperation({ summary: "List available subscription plans" })
  async listPlans() {
    return this.billingService.listPlans();
  }

  @Get("businesses/:businessId/subscription")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get current subscription for a business" })
  async getSubscription(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.billingService.getSubscription(businessId, userId);
  }

  @Post("businesses/:businessId/checkout")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: "Create a checkout session for a plan" })
  async createCheckout(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() body: CreateCheckoutDto,
  ) {
    return this.billingService.createCheckout(
      businessId,
      userId,
      body.planKey,
      body.provider,
    );
  }

  @Get("businesses/:businessId/verify-return")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      "Verify a completed checkout when the customer returns (webhook fallback)",
  })
  async verifyReturn(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Query("provider") provider: BillingProviderName,
    @Query("ref") ref: string,
  ) {
    if (!ref) {
      throw new BadRequestException("Missing payment reference");
    }
    return this.billingService.verifyReturnCheckout(
      businessId,
      userId,
      provider,
      ref,
    );
  }

  @Post("businesses/:businessId/cancel")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Cancel subscription at period end" })
  async cancel(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.billingService.cancelSubscription(businessId, userId);
  }

  @Public()
  @Post("webhooks/:provider")
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiOperation({ summary: "Payment provider webhook endpoint" })
  async webhook(
    @Param("provider") provider: BillingProviderName,
    @Req() req: Request & { rawBody?: Buffer },
    @Headers() headers: Record<string, string | string[] | undefined>,
  ) {
    const rawBody =
      req.rawBody ??
      (Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body)));
    return this.billingService.handleWebhook(provider, rawBody, headers);
  }
}
