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
import { ConnectWhatsAppDto } from "./dto/connect-whatsapp.dto";
import { WhatsAppService } from "./whatsapp.service";

@ApiTags("whatsapp")
@Controller("businesses/:businessId/whatsapp")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class WhatsAppAccountsController {
  constructor(private readonly whatsappService: WhatsAppService) {}

  @Post("account")
  @ApiOperation({ summary: "Connect a WhatsApp Business account" })
  async connect(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: ConnectWhatsAppDto,
  ) {
    return this.whatsappService.connectAccount(businessId, userId, dto);
  }

  @Get("account")
  @ApiOperation({ summary: "Get connected WhatsApp account" })
  async getAccount(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.whatsappService.getAccount(businessId, userId);
  }

  @Put("account")
  @ApiOperation({ summary: "Update WhatsApp account credentials" })
  async updateAccount(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: ConnectWhatsAppDto,
  ) {
    return this.whatsappService.connectAccount(businessId, userId, dto);
  }

  @Delete("account")
  @ApiOperation({ summary: "Disconnect WhatsApp account" })
  async disconnect(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.whatsappService.disconnectAccount(businessId, userId);
  }
}
