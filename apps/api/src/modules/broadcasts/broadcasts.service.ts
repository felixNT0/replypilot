import { BroadcastAudience } from "@prisma/client";
import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    Logger,
    NotFoundException
} from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { PrismaService } from "../../common/prisma/prisma.service";
import { AuditService } from "../../common/audit/audit.service";
import { WhatsAppService } from "../whatsapp/whatsapp.service";
import { BillingService } from "../billing/billing.service";
import { CreateBroadcastDto } from "./dto/create-broadcast.dto";
import { UpdateBroadcastDto } from "./dto/update-broadcast.dto";
import { verifyBusinessAccess } from "../../common/access/business-access";

const INACTIVE_THRESHOLD_DAYS = 30;

@Injectable()
export class BroadcastsService {
  private readonly logger = new Logger(BroadcastsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly whatsappService: WhatsAppService,
    private readonly billingService: BillingService,
  ) {}

  async create(businessId: string, userId: string, dto: CreateBroadcastDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const broadcast = await this.prisma.broadcast.create({
      data: {
        businessId,
        name: dto.name,
        message: dto.message,
        audience: (dto.audience || "all") as BroadcastAudience,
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
        ...(dto.audience !== undefined && {
          audience: dto.audience as BroadcastAudience,
        }),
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
    this.audit.log({
      userId,
      businessId,
      action: "broadcast.sent",
      resource: "Broadcast",
      resourceId: broadcastId,
    });
    await this.verifyBusinessAccess(businessId, userId);

    const broadcast = await this.prisma.broadcast.findFirst({
      where: { id: broadcastId, businessId },
    });

    if (!broadcast) {
      throw new NotFoundException("Broadcast not found");
    }

    await this.enforceBroadcastLimit(broadcast.businessId);

    const recipientCount = await this.startDelivery(broadcast);

    return {
      message: "Broadcast sending started",
      totalRecipients: recipientCount,
    };
  }

  @Cron("* * * * *")
  async processScheduledBroadcasts() {
    // Postgres advisory lock ensures only one instance runs the scheduler
    // when the API is scaled horizontally.
    const lockKey = 727272; // arbitrary stable key for broadcast scheduler
    const [{ acquired }] = await this.prisma.$queryRaw<
      [{ acquired: boolean }]
    >`SELECT pg_try_advisory_lock(${lockKey}) AS acquired`;

    if (!acquired) {
      return;
    }

    try {
      await this.runScheduledBroadcasts();
    } finally {
      await this.prisma.$queryRaw`SELECT pg_advisory_unlock(${lockKey})`;
    }
  }

  private async runScheduledBroadcasts() {
    const due = await this.prisma.broadcast.findMany({
      where: {
        status: "SCHEDULED",
        scheduledAt: { lte: new Date() },
      },
      take: 10,
    });

    for (const broadcast of due) {
      try {
        this.logger.log(`Processing scheduled broadcast: ${broadcast.id}`);
        await this.enforceBroadcastLimit(broadcast.businessId);
        await this.startDelivery(broadcast);
      } catch (error) {
        this.logger.error(
          `Failed to process scheduled broadcast ${broadcast.id}`,
          error,
        );
      }
    }
  }

  private async startDelivery(broadcast: {
    id: string;
    businessId: string;
    status: string;
    audience: string;
  }) {
    if (broadcast.status === "SENDING" || broadcast.status === "SENT") {
      throw new BadRequestException(
        `Broadcast cannot be sent in status: ${broadcast.status}`,
      );
    }

    const account = await this.prisma.whatsAppAccount.findFirst({
      where: { businessId: broadcast.businessId, isActive: true },
    });

    if (!account) {
      await this.prisma.broadcast.update({
        where: { id: broadcast.id },
        data: { status: "FAILED" },
      });
      throw new BadRequestException(
        "No active WhatsApp account configured for this business",
      );
    }

    const contacts = await this.resolveAudience(
      broadcast.businessId,
      broadcast.audience,
    );

    if (contacts.length === 0) {
      await this.prisma.broadcast.update({
        where: { id: broadcast.id },
        data: { status: "FAILED" },
      });
      throw new BadRequestException("No recipients found for this audience");
    }

    // Atomically claim the broadcast to prevent double-send races
    const claimed = await this.prisma.broadcast.updateMany({
      where: {
        id: broadcast.id,
        status: { notIn: ["SENDING", "SENT"] },
      },
      data: {
        status: "SENDING",
        totalRecipients: contacts.length,
        deliveredCount: 0,
        failedCount: 0,
      },
    });

    if (claimed.count === 0) {
      throw new BadRequestException(
        `Broadcast cannot be sent in status: ${broadcast.status}`,
      );
    }

    this.deliverBroadcast(broadcast.id, broadcast.businessId, contacts, {
      phoneNumberId: account.phoneNumberId,
      accessToken: account.accessToken,
      apiVersion: account.apiVersion,
    }).catch((error) => {
      this.logger.error(`Broadcast ${broadcast.id} delivery failed`, error);
      this.prisma.broadcast
        .update({
          where: { id: broadcast.id },
          data: { status: "FAILED" },
        })
        .catch(() => undefined);
    });

    return contacts.length;
  }

  private async enforceBroadcastLimit(businessId: string) {
    const plan = await this.billingService.getPlanLimits(businessId);
    const max = plan?.maxBroadcastsPerMonth;
    if (max == null) return;

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const sentThisMonth = await this.prisma.broadcast.count({
      where: {
        businessId,
        status: { in: ["SENT", "SENDING"] },
        sentAt: { gte: monthStart },
      },
    });

    if (sentThisMonth >= max) {
      throw new ForbiddenException(
        `Monthly broadcast limit reached for the ${plan.displayName} plan (${max}/month). Upgrade to send more broadcasts.`,
      );
    }
  }

  private async resolveAudience(businessId: string, audience: string) {
    const base = { businessId, deletedAt: null };

    switch (audience) {
      case "vip":
        return this.prisma.contact.findMany({
          where: {
            ...base,
            tagAssignments: {
              some: {
                tag: { name: { equals: "vip", mode: "insensitive" } },
              },
            },
          },
          select: { id: true, whatsappNumber: true },
        });
      case "subscribers":
        return this.prisma.contact.findMany({
          where: {
            ...base,
            tagAssignments: {
              some: {
                tag: {
                  name: { in: ["subscriber", "newsletter", "subscribers"] },
                },
              },
            },
          },
          select: { id: true, whatsappNumber: true },
        });
      case "inactive": {
        const threshold = new Date(
          Date.now() - INACTIVE_THRESHOLD_DAYS * 24 * 60 * 60 * 1000,
        );
        return this.prisma.contact.findMany({
          where: {
            ...base,
            conversations: {
              none: { updatedAt: { gte: threshold } },
            },
          },
          select: { id: true, whatsappNumber: true },
        });
      }
      case "all":
      default:
        return this.prisma.contact.findMany({
          where: base,
          select: { id: true, whatsappNumber: true },
        });
    }
  }

  private async deliverBroadcast(
    broadcastId: string,
    businessId: string,
    contacts: Array<{ id: string; whatsappNumber: string }>,
    credentials: {
      phoneNumberId: string;
      accessToken: string;
      apiVersion: string;
    },
  ) {
    const broadcast = await this.prisma.broadcast.findUniqueOrThrow({
      where: { id: broadcastId },
    });

    let delivered = 0;
    let failed = 0;

    for (const contact of contacts) {
      try {
        const conversation = await this.getOrCreateConversation(
          businessId,
          contact.id,
        );

        const response = await this.whatsappService.sendTextMessage(
          contact.whatsappNumber,
          broadcast.message,
          credentials,
        );

        await this.prisma.message.create({
          data: {
            conversationId: conversation.id,
            direction: "OUTGOING",
            senderType: "AI",
            content: broadcast.message,
            status: "SENT",
            providerMessageId: response.messages?.[0]?.id,
            sentAt: new Date(),
          },
        });

        await this.prisma.conversation.update({
          where: { id: conversation.id },
          data: { updatedAt: new Date() },
        });

        delivered++;
      } catch (error) {
        failed++;
        this.logger.warn(
          `Broadcast ${broadcastId} failed for contact ${contact.id}: ${error}`,
        );

        try {
          const conversation = await this.getOrCreateConversation(
            businessId,
            contact.id,
          );
          await this.prisma.message.create({
            data: {
              conversationId: conversation.id,
              direction: "OUTGOING",
              senderType: "AI",
              content: broadcast.message,
              status: "FAILED",
              failedAt: new Date(),
              failureReason:
                error instanceof Error ? error.message : "Unknown error",
            },
          });
        } catch {
          // Ignore secondary failure recording errors
        }
      }

      // Throttle to stay within WhatsApp rate limits (~80 msg/s, be conservative)
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    await this.prisma.broadcast.update({
      where: { id: broadcastId },
      data: {
        status: "SENT",
        sentAt: new Date(),
        deliveredCount: delivered,
        failedCount: failed,
      },
    });

    this.logger.log(
      `Broadcast ${broadcastId} completed: ${delivered} delivered, ${failed} failed`,
    );
  }

  private async getOrCreateConversation(
    businessId: string,
    contactId: string,
  ) {
    const existing = await this.prisma.conversation.findFirst({
      where: { businessId, contactId },
      orderBy: { createdAt: "desc" },
    });

    if (existing && existing.status !== "RESOLVED") {
      return existing;
    }

    return this.prisma.conversation.create({
      data: {
        businessId,
        contactId,
        mode: "AI",
        status: "OPEN",
      },
    });
  }

  private async verifyBusinessAccess(businessId: string, userId: string) {
    return verifyBusinessAccess(this.prisma, businessId, userId);
  }
}
