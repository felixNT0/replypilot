import { Injectable, Logger } from "@nestjs/common";
import * as crypto from "crypto";
import { Request, Response } from "express";
import { PrismaService } from "../../../common/prisma/prisma.service";
import { RoutingService } from "../../routing/routing.service";

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly routingService: RoutingService,
  ) {}

  verifyWebhook(req: Request, res: Response) {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    const verifyToken = process.env.META_VERIFY_TOKEN;

    if (mode === "subscribe" && token === verifyToken) {
      this.logger.log("Webhook verified successfully");
      return res.status(200).send(challenge);
    }

    this.logger.warn("Webhook verification failed");
    return res.status(403).send("Forbidden");
  }

  async handleWebhook(req: Request, res: Response) {
    try {
      const signature = req.headers["x-hub-signature-256"] as string;
      const body = req.body;

      // Validate webhook signature
      if (
        !this.validateSignature(signature, req.rawBody || JSON.stringify(body))
      ) {
        this.logger.warn("Invalid webhook signature");
        return res.status(403).send("Forbidden");
      }

      // Process webhook events
      if (body.object === "whatsapp_business_account") {
        const entries = body.entry || [];

        for (const entry of entries) {
          const changes = entry.changes || [];

          for (const change of changes) {
            if (change.field === "messages") {
              await this.processMessageEvent(change.value);
            } else if (change.field === "message_status") {
              await this.processMessageStatusEvent(change.value);
            }
          }
        }
      }

      return res.status(200).send("OK");
    } catch (error) {
      this.logger.error("Error handling webhook", error);
      return res.status(500).send("Internal Server Error");
    }
  }

  private validateSignature(signature: string, payload: string): boolean {
    const appSecret = process.env.META_APP_SECRET;
    if (!appSecret || !signature) {
      return false;
    }

    const expectedSignature =
      "sha256=" +
      crypto.createHmac("sha256", appSecret).update(payload).digest("hex");

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature),
    );
  }

  private async processMessageEvent(value: any) {
    try {
      const messages = value.messages || [];

      for (const message of messages) {
        // Skip messages sent by the business (we only handle incoming)
        if (message.from === message.to) {
          continue;
        }

        const phoneNumber = message.from;
        const messageId = message.id;
        const timestamp = new Date(Number(message.timestamp) * 1000);

        // Get or create contact
        const phoneNumberId = value.metadata.phone_number_id;
        const whatsappAccount = await this.prisma.whatsAppAccount.findFirst({
          where: { phoneNumberId },
          include: { phoneNumbers: true },
        });

        if (!whatsappAccount) {
          this.logger.warn(
            `WhatsApp account not found for phone number ID: ${phoneNumberId}`,
          );
          continue;
        }

        const businessId = whatsappAccount.businessId;

        // Find or create contact
        let contact = await this.prisma.contact.findUnique({
          where: { whatsappNumber: phoneNumber },
        });

        if (!contact) {
          contact = await this.prisma.contact.create({
            data: {
              businessId,
              whatsappNumber: phoneNumber,
            },
          });
        }

        // Find or create conversation
        let conversation = await this.prisma.conversation.findFirst({
          where: {
            contactId: contact.id,
            businessId,
          },
          orderBy: { createdAt: "desc" },
        });

        if (!conversation || conversation.status === "RESOLVED") {
          conversation = await this.prisma.conversation.create({
            data: {
              businessId,
              contactId: contact.id,
              mode: "AI",
              status: "OPEN",
            },
          });
        }

        // Check for duplicate message
        const existingMessage = await this.prisma.message.findUnique({
          where: { providerMessageId: messageId },
        });

        if (existingMessage) {
          this.logger.log(`Duplicate message ignored: ${messageId}`);
          continue;
        }

        // Extract text content
        let content = "";
        if (message.type === "text") {
          content = message.text?.body || "";
        } else {
          content = `[${message.type} message]`;
        }

        // Create message record
        await this.prisma.message.create({
          data: {
            conversationId: conversation.id,
            direction: "INCOMING",
            senderType: "CUSTOMER",
            content,
            status: "DELIVERED",
            providerMessageId: messageId,
            deliveredAt: timestamp,
            sentAt: timestamp,
          },
        });

        // Update conversation
        await this.prisma.conversation.update({
          where: { id: conversation.id },
          data: {
            lastCustomerMessageAt: timestamp,
            updatedAt: timestamp,
          },
        });

        // Apply smart routing rules for text messages
        if (content && message.type === "text") {
          try {
            await this.routingService.applyToConversation(
              conversation.id,
              businessId,
              content,
            );
          } catch (routingError) {
            this.logger.error("Routing evaluation failed", routingError);
          }
        }

        this.logger.log(
          `Message processed: ${messageId} for conversation: ${conversation.id}`,
        );
      }
    } catch (error) {
      this.logger.error("Error processing message event", error);
    }
  }

  private async processMessageStatusEvent(value: any) {
    try {
      const statuses = value.statuses || [];

      for (const status of statuses) {
        const messageId = status.id;
        const statusType = status.status;
        const timestamp = new Date(Number(status.timestamp) * 1000);

        const message = await this.prisma.message.findUnique({
          where: { providerMessageId: messageId },
        });

        if (!message) {
          this.logger.warn(`Message not found for status update: ${messageId}`);
          continue;
        }

        const updateData: any = {};

        if (statusType === "sent") {
          updateData.status = "SENT";
          updateData.sentAt = timestamp;
        } else if (statusType === "delivered") {
          updateData.status = "DELIVERED";
          updateData.deliveredAt = timestamp;
        } else if (statusType === "read") {
          updateData.status = "READ";
          updateData.readAt = timestamp;
        } else if (statusType === "failed") {
          updateData.status = "FAILED";
          updateData.failedAt = timestamp;
          updateData.failureReason =
            status.errors?.[0]?.title || "Unknown error";
        }

        await this.prisma.message.update({
          where: { id: message.id },
          data: updateData,
        });

        this.logger.log(
          `Message status updated: ${messageId} to ${statusType}`,
        );
      }
    } catch (error) {
      this.logger.error("Error processing message status event", error);
    }
  }
}
