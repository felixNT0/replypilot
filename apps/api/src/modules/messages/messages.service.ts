import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../common/prisma/prisma.service";
import { WhatsAppService } from "../whatsapp/whatsapp.service";
import { CreateMessageDto } from "./dto/create-message.dto";
import { SendMessageDto } from "./dto/send-message.dto";

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsappService: WhatsAppService,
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
      where: { id: conversationId, businessId },
    });

    if (!conversation) {
      throw new NotFoundException("Conversation not found");
    }

    return this.prisma.message.findMany({
      where: { conversationId },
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
      orderBy: { createdAt: "asc" },
    });
  }

  async sendMessage(
    conversationId: string,
    businessId: string,
    userId: string,
    dto: SendMessageDto,
  ) {
    await this.verifyBusinessAccess(businessId, userId);

    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, businessId },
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

    // Send through WhatsApp
    try {
      const response = await this.whatsappService.sendTextMessage(
        conversation.contact.whatsappNumber,
        dto.content,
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
          failureReason:
            error instanceof Error ? error.message : "Unknown error",
        },
      });

      this.logger.error(`Failed to send message: ${message.id}`, error);
      throw error;
    }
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
      throw new ForbiddenException("You do not have access to this business");
    }

    return membership;
  }
}
