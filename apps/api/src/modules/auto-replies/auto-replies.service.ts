import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { MatchType } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateAutoReplyDto } from "./dto/create-auto-reply.dto";
import { UpdateAutoReplyDto } from "./dto/update-auto-reply.dto";

@Injectable()
export class AutoRepliesService {
  private readonly logger = new Logger(AutoRepliesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(businessId: string, userId: string, dto: CreateAutoReplyDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const autoReply = await this.prisma.autoReply.create({
      data: {
        businessId,
        keyword: dto.keyword,
        response: dto.response,
        matchType: (dto.matchType || "contains") as MatchType,
        isActive: true,
      },
    });

    this.logger.log(`Auto-reply created: ${autoReply.id} for business: ${businessId}`);
    return autoReply;
  }

  async findByBusiness(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.autoReply.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });
  }

  async findById(autoReplyId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const autoReply = await this.prisma.autoReply.findFirst({
      where: { id: autoReplyId, businessId },
    });

    if (!autoReply) {
      throw new NotFoundException("Auto-reply not found");
    }

    return autoReply;
  }

  async update(autoReplyId: string, businessId: string, userId: string, dto: UpdateAutoReplyDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const autoReply = await this.prisma.autoReply.update({
      where: { id: autoReplyId },
      data: {
        ...dto,
        ...(dto.matchType !== undefined && {
          matchType: dto.matchType as MatchType,
        }),
      },
    });

    this.logger.log(`Auto-reply updated: ${autoReplyId}`);
    return autoReply;
  }

  async delete(autoReplyId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    await this.prisma.autoReply.delete({
      where: { id: autoReplyId },
    });

    this.logger.log(`Auto-reply deleted: ${autoReplyId}`);
    return { message: "Auto-reply deleted successfully" };
  }

  async findMatchingReply(businessId: string, message: string) {
    const replies = await this.prisma.autoReply.findMany({
      where: { businessId, isActive: true },
      orderBy: { createdAt: "asc" },
    });

    const lowerMessage = message.toLowerCase();

    for (const reply of replies) {
      const keyword = reply.keyword.toLowerCase();
      const matches =
        reply.matchType === "exact"
          ? lowerMessage === keyword
          : reply.matchType === "startsWith"
            ? lowerMessage.startsWith(keyword)
            : lowerMessage.includes(keyword);

      if (matches) {
        return reply;
      }
    }

    return null;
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
