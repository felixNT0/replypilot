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
import { DataRequestsService } from "./data-requests.service";
import { CreateDataRequestDto } from "./dto/create-data-request.dto";
import { UpdateDataRequestDto } from "./dto/update-data-request.dto";

@ApiTags("data-requests")
@Controller("businesses/:businessId/data-requests")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DataRequestsController {
  constructor(private readonly dataRequestsService: DataRequestsService) {}

  @Post()
  @ApiOperation({ summary: "Create a data request" })
  async create(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: CreateDataRequestDto,
  ) {
    return this.dataRequestsService.create(businessId, userId, dto);
  }

  @Get()
  @ApiOperation({ summary: "Get all data requests for a business" })
  async getRequests(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.dataRequestsService.findByBusiness(businessId, userId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get data request by ID" })
  async getRequest(
    @Param("businessId") businessId: string,
    @Param("id") requestId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.dataRequestsService.findById(requestId, businessId, userId);
  }

  @Put(":id")
  @ApiOperation({ summary: "Update data request" })
  async updateRequest(
    @Param("businessId") businessId: string,
    @Param("id") requestId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: UpdateDataRequestDto,
  ) {
    return this.dataRequestsService.update(requestId, businessId, userId, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete data request" })
  async deleteRequest(
    @Param("businessId") businessId: string,
    @Param("id") requestId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.dataRequestsService.delete(requestId, businessId, userId);
  }

  @Post(":id/process")
  @ApiOperation({ summary: "Process data request" })
  async processRequest(
    @Param("businessId") businessId: string,
    @Param("id") requestId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.dataRequestsService.process(requestId, businessId, userId);
  }
}
