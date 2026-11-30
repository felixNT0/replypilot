import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Post,
    Put,
    UseGuards,
} from "@nestjs/common";
import {
    ApiBearerAuth,
    ApiOperation,
    ApiTags,
} from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators/user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CreateRoutingRuleDto } from "./dto/create-routing-rule.dto";
import { EvaluateRoutingDto } from "./dto/evaluate-routing.dto";
import { UpdateRoutingRuleDto } from "./dto/update-routing-rule.dto";
import { RoutingService } from "./routing.service";

@ApiTags("routing")
@Controller("businesses/:businessId/routing")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RoutingController {
  constructor(private readonly routingService: RoutingService) {}

  @Post()
  @ApiOperation({ summary: "Create a routing rule" })
  async create(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: CreateRoutingRuleDto,
  ) {
    return this.routingService.create(businessId, userId, dto);
  }

  @Get()
  @ApiOperation({ summary: "Get all routing rules for a business" })
  async getRules(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.routingService.findByBusiness(businessId, userId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get routing rule by ID" })
  async getRule(
    @Param("businessId") businessId: string,
    @Param("id") ruleId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.routingService.findById(ruleId, businessId, userId);
  }

  @Put(":id")
  @ApiOperation({ summary: "Update routing rule" })
  async updateRule(
    @Param("businessId") businessId: string,
    @Param("id") ruleId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: UpdateRoutingRuleDto,
  ) {
    return this.routingService.update(ruleId, businessId, userId, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete routing rule" })
  async deleteRule(
    @Param("businessId") businessId: string,
    @Param("id") ruleId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.routingService.delete(ruleId, businessId, userId);
  }

  @Post("evaluate")
  @ApiOperation({ summary: "Evaluate routing rules against a message" })
  async evaluate(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: EvaluateRoutingDto,
  ) {
    return this.routingService.evaluate(businessId, userId, dto);
  }
}
