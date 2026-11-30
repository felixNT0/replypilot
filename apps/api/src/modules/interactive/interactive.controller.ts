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
import { CreateInteractiveDto } from "./dto/create-interactive.dto";
import { SendInteractiveDto } from "./dto/send-interactive.dto";
import { UpdateInteractiveDto } from "./dto/update-interactive.dto";
import { InteractiveService } from "./interactive.service";

@ApiTags("interactive")
@Controller("businesses/:businessId/interactive")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class InteractiveController {
  constructor(private readonly interactiveService: InteractiveService) {}

  @Post()
  @ApiOperation({ summary: "Create an interactive message" })
  async create(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: CreateInteractiveDto,
  ) {
    return this.interactiveService.create(businessId, userId, dto);
  }

  @Get()
  @ApiOperation({ summary: "Get all interactive messages for a business" })
  async getMessages(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.interactiveService.findByBusiness(businessId, userId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get interactive message by ID" })
  async getMessage(
    @Param("businessId") businessId: string,
    @Param("id") messageId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.interactiveService.findById(messageId, businessId, userId);
  }

  @Put(":id")
  @ApiOperation({ summary: "Update interactive message" })
  async updateMessage(
    @Param("businessId") businessId: string,
    @Param("id") messageId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: UpdateInteractiveDto,
  ) {
    return this.interactiveService.update(messageId, businessId, userId, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete interactive message" })
  async deleteMessage(
    @Param("businessId") businessId: string,
    @Param("id") messageId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.interactiveService.delete(messageId, businessId, userId);
  }

  @Post(":id/send")
  @ApiOperation({ summary: "Send interactive message to a conversation" })
  async sendMessage(
    @Param("businessId") businessId: string,
    @Param("id") messageId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: SendInteractiveDto,
  ) {
    return this.interactiveService.send(messageId, businessId, userId, dto);
  }
}
