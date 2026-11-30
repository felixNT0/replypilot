import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    Logger,
    NotFoundException
} from "@nestjs/common";
import { InteractiveType } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { WhatsAppService } from "../whatsapp/whatsapp.service";
import { CreateInteractiveDto } from "./dto/create-interactive.dto";
import { SendInteractiveDto } from "./dto/send-interactive.dto";
import { UpdateInteractiveDto } from "./dto/update-interactive.dto";

@Injectable()
export class InteractiveService {
  private readonly logger = new Logger(InteractiveService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsappService: WhatsAppService,
  ) {}

  async create(businessId: string, userId: string, dto: CreateInteractiveDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const message = await this.prisma.interactiveMessage.create({
      data: {
        businessId,
        name: dto.name,
        type: dto.type as InteractiveType,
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
      data: {
        ...dto,
        ...(dto.type !== undefined && {
          type: dto.type as InteractiveType,
        }),
      },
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

  async send(
    messageId: string,
    businessId: string,
    userId: string,
    dto: SendInteractiveDto,
  ) {
    await this.verifyBusinessAccess(businessId, userId);

    const interactive = await this.prisma.interactiveMessage.findFirst({
      where: { id: messageId, businessId },
    });

    if (!interactive) {
      throw new NotFoundException("Interactive message not found");
    }

    const conversation = await this.prisma.conversation.findFirst({
      where: { id: dto.conversationId, businessId },
      include: { contact: true },
    });

    if (!conversation) {
      throw new NotFoundException("Conversation not found");
    }

    if (conversation.mode === "AI") {
      throw new ForbiddenException(
        "Cannot send in AI mode. Take over the conversation first.",
      );
    }

    const account = await this.prisma.whatsAppAccount.findFirst({
      where: { businessId, isActive: true },
    });

    const credentials = account
      ? {
          phoneNumberId: account.phoneNumberId,
          accessToken: account.accessToken,
          apiVersion: account.apiVersion,
        }
      : undefined;

    const payload = this.buildPayload(interactive);

    const response = await this.whatsappService.sendInteractiveMessage(
      conversation.contact.whatsappNumber,
      payload,
      credentials,
    );

    const sentAt = new Date();
    const record = await this.prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: "OUTGOING",
        senderType: "HUMAN",
        content: `[Interactive: ${interactive.name}] ${interactive.content}`,
        status: "SENT",
        providerMessageId: response.messages?.[0]?.id,
        sentAt,
        sentById: userId,
      },
    });

    this.logger.log(
      `Interactive message ${messageId} sent to conversation ${conversation.id}`,
    );

    return record;
  }

  private buildPayload(interactive: {
    type: string;
    content: string;
    buttons: unknown;
    listItems: unknown;
    ctaUrl: string | null;
    ctaTitle: string | null;
  }) {
    const parse = (value: unknown): any[] => {
      if (Array.isArray(value)) return value;
      if (typeof value === "string") {
        try {
          const parsed = JSON.parse(value);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      }
      return [];
    };

    switch (interactive.type) {
      case "buttons":
        return {
          type: "button" as const,
          body: interactive.content,
          buttons: parse(interactive.buttons)
            .filter((b) => b?.title)
            .map((b) => ({ id: b.id || b.title, title: b.title })),
        };
      case "list": {
        const rows = parse(interactive.listItems)
          .filter((i) => i?.title)
          .map((i) => ({
            id: i.id || i.title,
            title: i.title,
            description: i.description,
          }));
        if (rows.length === 0) {
          throw new BadRequestException(
            "List interactive message has no items",
          );
        }
        return {
          type: "list" as const,
          body: interactive.content,
          sections: [{ title: "Options", rows }],
        };
      }
      case "cta":
        if (!interactive.ctaUrl) {
          throw new BadRequestException(
            "CTA interactive message requires a URL",
          );
        }
        return {
          type: "cta_url" as const,
          body: interactive.content,
          ctaUrl: interactive.ctaUrl,
          ctaTitle: interactive.ctaTitle || undefined,
        };
      default:
        throw new BadRequestException(
          `Unsupported interactive type: ${interactive.type}`,
        );
    }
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
