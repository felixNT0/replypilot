import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { MediaType } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { UploadMediaDto } from "./dto/upload-media.dto";

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(private readonly prisma: PrismaService) {}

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

  async findByBusiness(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.mediaFile.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });
  }

  async findById(mediaId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const mediaFile = await this.prisma.mediaFile.findFirst({
      where: { id: mediaId, businessId },
    });

    if (!mediaFile) {
      throw new NotFoundException("Media file not found");
    }

    return mediaFile;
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
    const membership = await this.prisma.businessMember.findUnique({
      where: {
        userId_businessId: {
          userId,
          businessId,
        },
      },
    });

    if (!membership) {
      throw new NotFoundException("Business not found or access denied");
    }

    return membership;
  }
}
