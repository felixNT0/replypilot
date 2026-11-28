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
import { BroadcastsService } from "./broadcasts.service";
import { CreateBroadcastDto } from "./dto/create-broadcast.dto";
import { UpdateBroadcastDto } from "./dto/update-broadcast.dto";

@ApiTags("broadcasts")
@Controller("businesses/:businessId/broadcasts")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BroadcastsController {
  constructor(private readonly broadcastsService: BroadcastsService) {}

  @Post()
  @ApiOperation({ summary: "Create a new broadcast" })
  async create(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: CreateBroadcastDto,
  ) {
    return this.broadcastsService.create(businessId, userId, dto);
  }

  @Get()
  @ApiOperation({ summary: "Get all broadcasts for a business" })
  async getBroadcasts(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.broadcastsService.findByBusiness(businessId, userId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get broadcast by ID" })
  async getBroadcast(
    @Param("businessId") businessId: string,
    @Param("id") broadcastId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.broadcastsService.findById(broadcastId, businessId, userId);
  }

  @Put(":id")
  @ApiOperation({ summary: "Update broadcast" })
  async updateBroadcast(
    @Param("businessId") businessId: string,
    @Param("id") broadcastId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: UpdateBroadcastDto,
  ) {
    return this.broadcastsService.update(broadcastId, businessId, userId, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete broadcast" })
  async deleteBroadcast(
    @Param("businessId") businessId: string,
    @Param("id") broadcastId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.broadcastsService.delete(broadcastId, businessId, userId);
  }

  @Post(":id/send")
  @ApiOperation({ summary: "Send broadcast" })
  async sendBroadcast(
    @Param("businessId") businessId: string,
    @Param("id") broadcastId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.broadcastsService.send(broadcastId, businessId, userId);
  }
}
