import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators/user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { MediaService } from "./media.service";
import { UploadMediaDto } from "./dto/upload-media.dto";

@ApiTags("media")
@Controller("businesses/:businessId/media")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post()
  @ApiOperation({ summary: "Upload media file" })
  async upload(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @Body() dto: UploadMediaDto,
  ) {
    return this.mediaService.upload(businessId, userId, dto);
  }

  @Get()
  @ApiOperation({ summary: "Get all media files for a business" })
  async getMedia(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.mediaService.findByBusiness(businessId, userId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get media file by ID" })
  async getMediaFile(
    @Param("businessId") businessId: string,
    @Param("id") mediaId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.mediaService.findById(mediaId, businessId, userId);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete media file" })
  async deleteMedia(
    @Param("businessId") businessId: string,
    @Param("id") mediaId: string,
    @CurrentUser("id") userId: string,
  ) {
    return this.mediaService.delete(mediaId, businessId, userId);
  }
}
