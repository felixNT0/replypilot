import {
    BadRequestException,
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Post,
    UploadedFile,
    UseGuards,
    UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
    ApiBearerAuth,
    ApiConsumes,
    ApiOperation,
    ApiTags,
} from "@nestjs/swagger";
import { memoryStorage } from "multer";
import { CurrentUser } from "../../common/decorators/user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { UploadMediaDto } from "./dto/upload-media.dto";
import { MediaService } from "./media.service";

export { UPLOAD_DIR } from "../../common/storage/upload-dir";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "video/mp4",
  "audio/ogg",
  "audio/mpeg",
  "application/pdf",
]);

@ApiTags("media")
@Controller("businesses/:businessId/media")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post("upload")
  @ApiOperation({ summary: "Upload a media file" })
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(
    FileInterceptor("file", {
      storage: memoryStorage(),
      limits: { fileSize: 20 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
          cb(null, true);
        } else {
          cb(
            new BadRequestException(
              `File type ${file.mimetype} is not allowed`,
            ),
            false,
          );
        }
      },
    }),
  )
  async uploadFile(
    @Param("businessId") businessId: string,
    @CurrentUser("id") userId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException("No file uploaded");
    }

    return this.mediaService.uploadFile(businessId, userId, {
      name: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      buffer: file.buffer,
    });
  }

  @Post()
  @ApiOperation({ summary: "Register media file metadata" })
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
