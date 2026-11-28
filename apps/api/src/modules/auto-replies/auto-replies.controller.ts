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
import { AutoRepliesService } from "./auto-replies.service";
import { CreateAutoReplyDto } from "./dto/create-auto-reply.dto";
import { UpdateAutoReplyDto } from "./dto/update-auto-reply.dto";

@ApiTags("auto-replies")
@Controller("businesses/:businessId/auto-replies")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AutoRepliesController {
  constructor(private readonly autoRepliesService: AutoRepliesService) {}

  @Post()
  @ApiOperation({ summary: "Create a new auto-reply" })
  async create(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: CreateAutoReplyDto,
  ) {
    return this.autoRepliesService.create(businessId, userId, dto);
  }

  @Get()
  @ApiOperation({ summary: "Get all auto-replies for a business" })
  async getAutoReplies(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.autoRepliesService.findByBusiness(businessId, userId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get auto-reply by ID" })
  async getAutoReply(
    @Param("businessId") businessId: string,
    @Param("id") autoReplyId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.autoRepliesService.findById(autoReplyId, businessId, userId);
  }

  @Put(":id")
  @ApiOperation({ summary: "Update auto-reply" })
  async updateAutoReply(
    @Param("businessId") businessId: string,
    @Param("id") autoReplyId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: UpdateAutoReplyDto,
  ) {
    return this.autoRepliesService.update(autoReplyId, businessId, userId, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete auto-reply" })
  async deleteAutoReply(
    @Param("businessId") businessId: string,
    @Param("id") autoReplyId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.autoRepliesService.delete(autoReplyId, businessId, userId);
  }
}
