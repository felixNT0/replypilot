import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    Logger,
    NotFoundException,
} from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { verifyBusinessAccess } from "../../common/access/business-access";
import { PrismaService } from "../../common/prisma/prisma.service";
import { markFirstResponse } from "../../common/sla/sla.util";
import { StorageService } from "../../common/storage/storage.service";
import { WhatsAppService } from "../whatsapp/whatsapp.service";
import { CreateMessageDto } from "./dto/create-message.dto";
import { SendMediaMessageDto } from "./dto/send-media-message.dto";
import { SendMessageDto } from "./dto/send-message.dto";

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsappService: WhatsAppService,
    private readonly storage: StorageService,
  ) {}

  async create(businessId: string, userId: string, dto: CreateMessageDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const message = await this.prisma.message.create({
      data: {
        ...dto,
        sentById: dto.senderType === "HUMAN" ? userId : null,
      },
      include: {
        conversation: true,
        sentBy: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    this.logger.log(
      `Message created: ${message.id} for conversation: ${dto.conversationId}`,
    );

    return message;
  }

  async findByConversation(
    conversationId: string,
    businessId: string,
    userId: string,
  ) {
    await this.verifyBusinessAccess(businessId, userId);

    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, businessId, deletedAt: null },
    });

    if (!conversation) {
      throw new NotFoundException("Conversation not found");
    }

    // Fetch the latest 500 messages (desc) then return oldest-first
    const latest = await this.prisma.message.findMany({
      where: { conversationId, deletedAt: null },
      include: {
        sentBy: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    });

    return latest.reverse();
  }

  async sendMessage(
    conversationId: string,
    businessId: string,
    userId: string,
    dto: SendMessageDto,
  ) {
    await this.verifyBusinessAccess(businessId, userId);

    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, businessId, deletedAt: null },
      include: { contact: true },
    });

    if (!conversation) {
      throw new NotFoundException("Conversation not found");
    }

    if (conversation.mode === "AI") {
      throw new ForbiddenException(
        "Cannot send message in AI mode. Take over the conversation first.",
      );
    }

    // Create message record
    const message = await this.prisma.message.create({
      data: {
        conversationId,
        direction: "OUTGOING",
        senderType: "HUMAN",
        content: dto.content,
        status: "PENDING",
        sentById: userId,
      },
      include: {
        sentBy: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    await markFirstResponse(this.prisma, conversationId);

    // Send through WhatsApp
    try {
      const credentials = await this.getCredentials(businessId);
      const response = await this.whatsappService.sendTextMessage(
        conversation.contact.whatsappNumber,
        dto.content,
        credentials,
      );

      const providerMessageId = response.messages?.[0]?.id;

      // Update message with provider message ID
      await this.prisma.message.update({
        where: { id: message.id },
        data: {
          providerMessageId,
          status: "SENT",
          sentAt: new Date(),
        },
      });

      this.logger.log(`Message sent: ${message.id} via WhatsApp`);

      return await this.prisma.message.findUnique({
        where: { id: message.id },
        include: {
          sentBy: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      });
    } catch (error) {
      // Mark message as failed
      await this.prisma.message.update({
        where: { id: message.id },
        data: {
          status: "FAILED",
          failedAt: new Date(),
          retryCount: { increment: 1 },
          failureReason:
            error instanceof Error ? error.message : "Unknown error",
        },
      });

      this.logger.error(`Failed to send message: ${message.id}`, error);
      throw error;
    }
  }

  async sendMediaMessage(
    conversationId: string,
    businessId: string,
    userId: string,
    dto: SendMediaMessageDto,
  ) {
    await this.verifyBusinessAccess(businessId, userId);

    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, businessId, deletedAt: null },
      include: { contact: true },
    });

    if (!conversation) {
      throw new NotFoundException("Conversation not found");
    }

    if (conversation.mode === "AI") {
      throw new ForbiddenException(
        "Cannot send message in AI mode. Take over the conversation first.",
      );
    }

    const mediaUrl = await this.resolveMediaUrl(dto.mediaUrl);
    const caption = dto.caption || `[${dto.type}]`;

    const message = await this.prisma.message.create({
      data: {
        conversationId,
        direction: "OUTGOING",
        senderType: "HUMAN",
        content: caption,
        status: "PENDING",
        sentById: userId,
      },
    });

    try {
      const credentials = await this.getCredentials(businessId);
      const response = await this.whatsappService.sendMediaMessage(
        conversation.contact.whatsappNumber,
        {
          type: dto.type,
          link: mediaUrl,
          caption: dto.caption,
          filename: dto.filename,
        },
        credentials,
      );

      await this.prisma.message.update({
        where: { id: message.id },
        data: {
          providerMessageId: response.messages?.[0]?.id,
          status: "SENT",
          sentAt: new Date(),
        },
      });

      return this.prisma.message.findUnique({ where: { id: message.id } });
    } catch (error) {
      await this.prisma.message.update({
        where: { id: message.id },
        data: {
          status: "FAILED",
          failedAt: new Date(),
          retryCount: { increment: 1 },
          failureReason:
            error instanceof Error ? error.message : "Unknown error",
        },
      });
      this.logger.error(`Failed to send media message: ${message.id}`, error);
      throw error;
    }
  }

  private async resolveMediaUrl(url: string): Promise<string> {
    if (url.startsWith("s3:")) {
      return this.storage.resolveUrl(url, 24 * 3600);
    }
    if (url.startsWith("/uploads/")) {
      return this.storage.resolveUrl(url);
    }
    if (url.startsWith("http://") || url.startsWith("https://")) {
      const parsed = new URL(url);
      const host = parsed.hostname;
      const isPrivate =
        host === "localhost" ||
        host === "127.0.0.1" ||
        host === "::1" ||
        host.endsWith(".local") ||
        /^10\./.test(host) ||
        /^192\.168\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
        host.startsWith("169.254.");
      if (isPrivate) {
        throw new BadRequestException("Media URL must be publicly accessible");
      }
      return url;
    }
    const base =
      process.env.PUBLIC_API_URL ||
      process.env.API_PUBLIC_URL ||
      `http://localhost:${process.env.PORT || 3002}`;
    return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
  }

  private async getCredentials(businessId: string) {
    const account = await this.prisma.whatsAppAccount.findFirst({
      where: { businessId, isActive: true },
    });

    if (!account) {
      return undefined;
    }

    return {
      phoneNumberId: account.phoneNumberId,
      accessToken: account.accessToken,
      apiVersion: account.apiVersion,
    };
  }

  async updateStatus(providerMessageId: string, status: string) {
    const updateData: any = { status };

    if (status === "DELIVERED") {
      updateData.deliveredAt = new Date();
    } else if (status === "READ") {
      updateData.readAt = new Date();
    }

    const message = await this.prisma.message.updateMany({
      where: { providerMessageId },
      data: updateData,
    });

    this.logger.log(
      `Message status updated: ${providerMessageId} to ${status}`,
    );

    return message;
  }

  @Cron("*/5 * * * *")
  async retryFailedMessages() {
    const failed = await this.prisma.message.findMany({
      where: {
        status: "FAILED",
        retryCount: { lt: 3 },
        direction: "OUTGOING",
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
      include: {
        conversation: { include: { contact: true } },
      },
      take: 20,
    });

    for (const msg of failed) {
      try {
        const credentials = await this.getCredentials(
          msg.conversation.businessId,
        );
        if (!credentials) continue;

        const response = await this.whatsappService.sendTextMessage(
          msg.conversation.contact.whatsappNumber,
          msg.content,
          credentials,
        );

        await this.prisma.message.update({
          where: { id: msg.id },
          data: {
            status: "SENT",
            sentAt: new Date(),
            providerMessageId: response.messages?.[0]?.id,
            failureReason: null,
          },
        });
        this.logger.log(`Retried message ${msg.id} successfully`);
      } catch {
        await this.prisma.message.update({
          where: { id: msg.id },
          data: { retryCount: { increment: 1 } },
        });
        this.logger.warn(`Retry failed for message ${msg.id}`);
      }
    }
  }

  private async verifyBusinessAccess(businessId: string, userId: string) {
    return verifyBusinessAccess(this.prisma, businessId, userId);
  }
}
