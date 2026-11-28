import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateInteractiveDto } from "./dto/create-interactive.dto";
import { UpdateInteractiveDto } from "./dto/update-interactive.dto";

@Injectable()
export class InteractiveService {
  private readonly logger = new Logger(InteractiveService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(businessId: string, userId: string, dto: CreateInteractiveDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const message = await this.prisma.interactiveMessage.create({
      data: {
        businessId,
        name: dto.name,
        type: dto.type,
        content: dto.content,
        buttons: dto.buttons,
        listItems: dto.listItems,
        ctaUrl: dto.ctaUrl,
        ctaTitle: dto.ctaTitle,
      },
    });

    this.logger.log(`Interactive message created: ${message.id} for business: ${businessId}`);
    return message;
  }

  async findByBusiness(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.interactiveMessage.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });
  }

  async findById(messageId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const message = await this.prisma.interactiveMessage.findFirst({
      where: { id: messageId, businessId },
    });

    if (!message) {
      throw new NotFoundException("Interactive message not found");
    }

    return message;
  }

  async update(messageId: string, businessId: string, userId: string, dto: UpdateInteractiveDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const message = await this.prisma.interactiveMessage.update({
      where: { id: messageId },
      data: dto,
    });

    this.logger.log(`Interactive message updated: ${messageId}`);
    return message;
  }

  async delete(messageId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    await this.prisma.interactiveMessage.delete({
      where: { id: messageId },
    });

    this.logger.log(`Interactive message deleted: ${messageId}`);
    return { message: "Interactive message deleted successfully" };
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
