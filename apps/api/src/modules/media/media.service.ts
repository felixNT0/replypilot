import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { MediaType } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { StorageService } from "../../common/storage/storage.service";
import { UploadMediaDto } from "./dto/upload-media.dto";
import { verifyBusinessAccess } from "../../common/access/business-access";

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async upload(businessId: string, userId: string, dto: UploadMediaDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const mediaFile = await this.prisma.mediaFile.create({
      data: {
        businessId,
        name: dto.name,
        type: dto.type as MediaType,
        size: dto.size,
        url: dto.url,
        uploadedBy: userId,
        usedInMessages: 0,
      },
    });

    this.logger.log(`Media uploaded: ${mediaFile.id} for business: ${businessId}`);
    return mediaFile;
  }

  async uploadFile(
    businessId: string,
    userId: string,
    file: {
      name: string;
      mimetype: string;
      size: number;
      buffer: Buffer;
    },
  ) {
    await this.verifyBusinessAccess(businessId, userId);

    const ext = file.name.includes(".")
      ? `.${file.name.split(".").pop()}`
      : "";
    const stored = await this.storage.put(
      businessId,
      `${Date.now()}${ext}`,
      file.buffer,
      file.mimetype,
    );

    const typeMap: Record<string, MediaType> = {
      "image/jpeg": "image",
      "image/png": "image",
      "image/gif": "image",
      "image/webp": "image",
      "video/mp4": "video",
      "video/quicktime": "video",
      "audio/mpeg": "audio",
      "audio/ogg": "audio",
      "audio/mp4": "audio",
      "application/pdf": "document",
    };

    return this.prisma.mediaFile.create({
      data: {
        businessId,
        name: file.name,
        type: typeMap[file.mimetype] || "document",
        size: file.size,
        url: stored,
        uploadedBy: userId,
        usedInMessages: 0,
      },
    });
  }

  async findByBusiness(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const files = await this.prisma.mediaFile.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });

    return Promise.all(
      files.map(async (f) => ({
        ...f,
        url: await this.storage.resolveUrl(f.url),
      })),
    );
  }

  async findById(mediaId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const mediaFile = await this.prisma.mediaFile.findFirst({
      where: { id: mediaId, businessId },
    });

    if (!mediaFile) {
      throw new NotFoundException("Media file not found");
    }

    return {
      ...mediaFile,
      url: await this.storage.resolveUrl(mediaFile.url),
    };
  }

  async delete(mediaId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    await this.prisma.mediaFile.delete({
      where: { id: mediaId },
    });

    this.logger.log(`Media deleted: ${mediaId}`);
    return { message: "Media file deleted successfully" };
  }

  private async verifyBusinessAccess(businessId: string, userId: string) {
    return verifyBusinessAccess(this.prisma, businessId, userId);
  }
}
