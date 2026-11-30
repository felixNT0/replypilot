import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { firstValueFrom } from "rxjs";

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
}
