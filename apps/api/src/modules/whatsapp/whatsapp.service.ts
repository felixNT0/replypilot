import { HttpService } from "@nestjs/axios";
import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    Logger,
    NotFoundException
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { firstValueFrom } from "rxjs";
import { PrismaService } from "../../common/prisma/prisma.service";
import { ConnectWhatsAppDto } from "./dto/connect-whatsapp.dto";

export interface WhatsAppCredentials {
  phoneNumberId: string;
  accessToken: string;
  apiVersion?: string;
}

@Injectable()
export class WhatsAppService {
  private readonly logger = new Logger(WhatsAppService.name);
  private readonly apiVersion: string;
  private readonly phoneNumberId: string;
  private readonly accessToken: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.apiVersion =
      this.configService.get<string>("WHATSAPP_API_VERSION") || "v20.0";
    this.phoneNumberId =
      this.configService.get<string>("WHATSAPP_PHONE_NUMBER_ID") || "";
    this.accessToken =
      this.configService.get<string>("WHATSAPP_ACCESS_TOKEN") || "";
  }

  private resolveCredentials(
    credentials?: WhatsAppCredentials,
  ): WhatsAppCredentials {
    return {
      phoneNumberId: credentials?.phoneNumberId || this.phoneNumberId,
      accessToken: credentials?.accessToken || this.accessToken,
      apiVersion: credentials?.apiVersion || this.apiVersion,
    };
  }

  private async postMessage(
    payload: Record<string, unknown>,
    credentials?: WhatsAppCredentials,
  ): Promise<any> {
    const creds = this.resolveCredentials(credentials);
    const url = `https://graph.facebook.com/${creds.apiVersion}/${creds.phoneNumberId}/messages`;

    const headers = {
      Authorization: `Bearer ${creds.accessToken}`,
      "Content-Type": "application/json",
    };

    const response = await firstValueFrom(
      this.httpService.post(url, payload, { headers }),
    );

    return response.data;
  }

  async sendTextMessage(
    to: string,
    text: string,
    credentials?: WhatsAppCredentials,
  ): Promise<any> {
    try {
      const data = await this.postMessage(
        {
          messaging_product: "whatsapp",
          to,
          type: "text",
          text: { body: text },
        },
        credentials,
      );

      this.logger.log("Message sent successfully", {
        to,
        messageId: data.messages?.[0]?.id,
      });
      return data;
    } catch (error) {
      this.logger.error("Failed to send WhatsApp message", error);
      throw error;
    }
  }

  async sendTemplateMessage(
    to: string,
    templateName: string,
    languageCode: string,
    components?: unknown[],
    credentials?: WhatsAppCredentials,
  ): Promise<any> {
    try {
      const data = await this.postMessage(
        {
          messaging_product: "whatsapp",
          to,
          type: "template",
          template: {
            name: templateName,
            language: { code: languageCode },
            ...(components ? { components } : {}),
          },
        },
        credentials,
      );

      this.logger.log("Template message sent successfully", {
        to,
        templateName,
        messageId: data.messages?.[0]?.id,
      });
      return data;
    } catch (error) {
      this.logger.error("Failed to send WhatsApp template message", error);
      throw error;
    }
  }

  async sendInteractiveMessage(
    to: string,
    interactive: {
      type: "button" | "list" | "cta_url";
      body: string;
      header?: string;
      footer?: string;
      buttons?: Array<{ id: string; title: string }>;
      sections?: Array<{
        title?: string;
        rows: Array<{ id: string; title: string; description?: string }>;
      }>;
      ctaUrl?: string;
      ctaTitle?: string;
    },
    credentials?: WhatsAppCredentials,
  ): Promise<any> {
    try {
      const interactivePayload: Record<string, unknown> = {
        type: interactive.type,
        body: { text: interactive.body },
      };

      if (interactive.header) {
        interactivePayload.header = { type: "text", text: interactive.header };
      }
      if (interactive.footer) {
        interactivePayload.footer = { text: interactive.footer };
      }

      if (interactive.type === "button" && interactive.buttons?.length) {
        interactivePayload.action = {
          buttons: interactive.buttons.slice(0, 3).map((b) => ({
            type: "reply",
            reply: { id: b.id, title: b.title.slice(0, 20) },
          })),
        };
      } else if (interactive.type === "list" && interactive.sections?.length) {
        interactivePayload.action = {
          button: "Options",
          sections: interactive.sections.map((s) => ({
            title: s.title,
            rows: s.rows.map((r) => ({
              id: r.id,
              title: r.title.slice(0, 24),
              ...(r.description
                ? { description: r.description.slice(0, 72) }
                : {}),
            })),
          })),
        };
      } else if (interactive.type === "cta_url" && interactive.ctaUrl) {
        interactivePayload.action = {
          name: "cta_url",
          parameters: {
            display_text: (interactive.ctaTitle || "Open link").slice(0, 20),
            url: interactive.ctaUrl,
          },
        };
      }

      const data = await this.postMessage(
        {
          messaging_product: "whatsapp",
          to,
          type: "interactive",
          interactive: interactivePayload,
        },
        credentials,
      );

      this.logger.log("Interactive message sent", {
        to,
        type: interactive.type,
        messageId: data.messages?.[0]?.id,
      });
      return data;
    } catch (error) {
      this.logger.error("Failed to send interactive message", error);
      throw error;
    }
  }

  async sendMediaMessage(
    to: string,
    media: {
      type: "image" | "video" | "audio" | "document";
      link: string;
      caption?: string;
      filename?: string;
    },
    credentials?: WhatsAppCredentials,
  ): Promise<any> {
    try {
      const mediaPayload: Record<string, unknown> = { link: media.link };
      if (media.caption) mediaPayload.caption = media.caption;
      if (media.filename) mediaPayload.filename = media.filename;

      const data = await this.postMessage(
        {
          messaging_product: "whatsapp",
          to,
          type: media.type,
          [media.type]: mediaPayload,
        },
        credentials,
      );

      this.logger.log("Media message sent", {
        to,
        type: media.type,
        messageId: data.messages?.[0]?.id,
      });
      return data;
    } catch (error) {
      this.logger.error("Failed to send media message", error);
      throw error;
    }
  }

  async markMessageAsRead(
    messageId: string,
    credentials?: WhatsAppCredentials,
  ): Promise<void> {
    try {
      const creds = this.resolveCredentials(credentials);
      const url = `https://graph.facebook.com/${creds.apiVersion}/${creds.phoneNumberId}/messages`;

      const payload = {
        messaging_product: "whatsapp",
        status: "read",
        message_id: messageId,
      };

      const headers = {
        Authorization: `Bearer ${creds.accessToken}`,
        "Content-Type": "application/json",
      };

      await firstValueFrom(
        this.httpService.post(url, payload, { headers }),
      );

      this.logger.log("Message marked as read", { messageId });
    } catch (error) {
      this.logger.error("Failed to mark message as read", error);
      throw error;
    }
  }

  async connectAccount(
    businessId: string,
    userId: string,
    dto: ConnectWhatsAppDto,
  ) {
    await this.verifyBusinessAccess(businessId, userId);

    const existing = await this.prisma.whatsAppAccount.findFirst({
      where: { businessId },
    });

    if (!existing && !dto.accessToken) {
      throw new BadRequestException(
        "accessToken is required when connecting a new account",
      );
    }

    const data = {
      phoneNumberId: dto.phoneNumberId,
      businessAccountId: dto.businessAccountId,
      accessToken: dto.accessToken,
      verifyToken: dto.verifyToken,
      appSecret: dto.appSecret,
      apiVersion: dto.apiVersion,
      isActive: dto.isActive ?? true,
    };

    const account = existing
      ? await this.prisma.whatsAppAccount.update({
          where: { id: existing.id },
          data,
        })
      : await this.prisma.whatsAppAccount.create({
          data: { businessId, ...data },
        });

    this.logger.log(`WhatsApp account connected for business: ${businessId}`);

    return this.sanitizeAccount(account);
  }

  async getAccount(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const account = await this.prisma.whatsAppAccount.findFirst({
      where: { businessId },
      include: { phoneNumbers: true },
    });

    if (!account) {
      throw new NotFoundException("No WhatsApp account configured");
    }

    return this.sanitizeAccount(account);
  }

  async disconnectAccount(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const account = await this.prisma.whatsAppAccount.findFirst({
      where: { businessId },
    });

    if (!account) {
      throw new NotFoundException("No WhatsApp account configured");
    }

    await this.prisma.whatsAppAccount.delete({ where: { id: account.id } });

    this.logger.log(`WhatsApp account disconnected for business: ${businessId}`);

    return { message: "WhatsApp account disconnected" };
  }

  private sanitizeAccount(account: any) {
    const { accessToken, appSecret, verifyToken, ...rest } = account;
    return {
      ...rest,
      accessToken: accessToken
        ? `••••${accessToken.slice(-4)}`
        : undefined,
      appSecret: appSecret ? "••••••••" : undefined,
      verifyToken: verifyToken ? "••••••••" : undefined,
      hasCredentials: Boolean(accessToken),
    };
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
