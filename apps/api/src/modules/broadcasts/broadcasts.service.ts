import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateBroadcastDto } from "./dto/create-broadcast.dto";
import { UpdateBroadcastDto } from "./dto/update-broadcast.dto";

@Injectable()
export class BroadcastsService {
  private readonly logger = new Logger(BroadcastsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(businessId: string, userId: string, dto: CreateBroadcastDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const broadcast = await this.prisma.broadcast.create({
      data: {
        businessId,
        name: dto.name,
        message: dto.message,
        audience: dto.audience || "all",
        status: dto.scheduledAt ? "SCHEDULED" : "DRAFT",
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
        totalRecipients: 0,
        deliveredCount: 0,
        failedCount: 0,
      },
    });

    this.logger.log(`Broadcast created: ${broadcast.id} for business: ${businessId}`);
    return broadcast;
  }

  async findByBusiness(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.broadcast.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });
  }

  async findById(broadcastId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const broadcast = await this.prisma.broadcast.findFirst({
      where: { id: broadcastId, businessId },
    });

    if (!broadcast) {
      throw new NotFoundException("Broadcast not found");
    }

    return broadcast;
  }

  async update(broadcastId: string, businessId: string, userId: string, dto: UpdateBroadcastDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const broadcast = await this.prisma.broadcast.update({
      where: { id: broadcastId },
      data: {
        ...dto,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
      },
    });

    this.logger.log(`Broadcast updated: ${broadcastId}`);
    return broadcast;
  }

  async delete(broadcastId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    await this.prisma.broadcast.delete({
      where: { id: broadcastId },
    });

    this.logger.log(`Broadcast deleted: ${broadcastId}`);
    return { message: "Broadcast deleted successfully" };
  }

  async send(broadcastId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const broadcast = await this.prisma.broadcast.findFirst({
      where: { id: broadcastId, businessId },
    });

    if (!broadcast) {
      throw new NotFoundException("Broadcast not found");
    }

    // Update status to SENDING
    await this.prisma.broadcast.update({
      where: { id: broadcastId },
      data: { status: "SENDING" },
    });

    // In a real implementation, this would send messages via WhatsApp API
    // For now, we'll simulate the sending process
    setTimeout(async () => {
      const totalRecipients = 100; // Mock value
      const deliveredCount = Math.floor(totalRecipients * 0.95);
      const failedCount = totalRecipients - deliveredCount;

      await this.prisma.broadcast.update({
        where: { id: broadcastId },
        data: {
          status: "SENT",
          sentAt: new Date(),
          totalRecipients,
          deliveredCount,
          failedCount,
        },
      });

      this.logger.log(`Broadcast sent: ${broadcastId}`);
    }, 2000);

    return { message: "Broadcast sending started" };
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
