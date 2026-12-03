import { Injectable, Logger } from "@nestjs/common";
import * as crypto from "crypto";
import { Request, Response } from "express";
import { PrismaService } from "../../../common/prisma/prisma.service";
import { markFirstResponse } from "../../../common/sla/sla.util";
import { AiService } from "../../ai/ai.service";
import { BillingService } from "../../billing/billing.service";
import { AutoRepliesService } from "../../auto-replies/auto-replies.service";
import { RoutingService } from "../../routing/routing.service";
import { WebsocketsGateway } from "../../websockets/websockets.gateway";
import { WhatsAppService } from "../whatsapp.service";

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly routingService: RoutingService,
    private readonly whatsappService: WhatsAppService,
    private readonly aiService: AiService,
    private readonly autoRepliesService: AutoRepliesService,
    private readonly billingService: BillingService,
    private readonly websocketsGateway: WebsocketsGateway,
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

    const sigBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSignature);

    if (sigBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(sigBuffer, expectedBuffer);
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
        const normalizedPhone = phoneNumber.replace(/\D/g, "");

        // Atomic: contact upsert + duplicate check + conversation + message
        const result = await this.prisma.$transaction(async (tx) => {
          const contact = await tx.contact.upsert({
            where: {
              businessId_whatsappNumber: {
                businessId,
                whatsappNumber: normalizedPhone,
              },
            },
            create: { businessId, whatsappNumber: normalizedPhone },
            update: { deletedAt: null },
          });

          // Check for duplicate message
          const existingMessage = await tx.message.findUnique({
            where: { providerMessageId: messageId },
          });

          if (existingMessage) {
            return { duplicate: true as const };
          }

          // Find latest conversation for this contact
          let conversation = await tx.conversation.findFirst({
            where: { contactId: contact.id, businessId, deletedAt: null },
            orderBy: { createdAt: "desc" },
          });

          if (!conversation || conversation.status === "RESOLVED") {
            conversation = await tx.conversation.create({
              data: {
                businessId,
                contactId: contact.id,
                mode: "AI",
                status: "OPEN",
              },
            });
            // Round-robin assignment to the least-loaded member
            const members = await tx.businessMember.findMany({
              where: { businessId },
              select: { userId: true },
            });
            if (members.length > 0) {
              const counts = await tx.conversation.groupBy({
                by: ["assignedToId"],
                where: {
                  businessId,
                  status: "OPEN",
                  assignedToId: { in: members.map((m) => m.userId) },
                  deletedAt: null,
                },
                _count: { _all: true },
              });
              const load = new Map(
                counts.map((c) => [c.assignedToId, c._count._all]),
              );
              let best = members[0].userId;
              let bestLoad = Infinity;
              for (const m of members) {
                const n = load.get(m.userId) ?? 0;
                if (n < bestLoad) {
                  bestLoad = n;
                  best = m.userId;
                }
              }
              conversation = await tx.conversation.update({
                where: { id: conversation.id },
                data: { assignedToId: best },
              });
            }
          }

          // Extract text content
          const content =
            message.type === "text"
              ? message.text?.body || ""
              : `[${message.type} message]`;

          await tx.message.create({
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

          await tx.conversation.update({
            where: { id: conversation.id },
            data: {
              lastCustomerMessageAt: timestamp,
              updatedAt: timestamp,
            },
          });

          return {
            duplicate: false as const,
            conversation,
            contact,
            content,
          };
        });

        if (result.duplicate) {
          this.logger.log(`Duplicate message ignored: ${messageId}`);
          continue;
        }

        const { conversation, content } = result;

        // Apply smart routing rules for text messages
        let routedToHuman = false;
        if (content && message.type === "text") {
          try {
            const routingResult =
              await this.routingService.applyToConversation(
                conversation.id,
                businessId,
                content,
              );
            routedToHuman = routingResult.applied === true;
          } catch (routingError) {
            this.logger.error("Routing evaluation failed", routingError);
          }
        }

        // Notify connected clients of the new inbound message
        this.websocketsGateway.broadcastToBusiness(businessId, "new-message", {
          conversationId: conversation.id,
          message: {
            id: messageId,
            direction: "INCOMING",
            senderType: "CUSTOMER",
            content,
            createdAt: timestamp,
          },
        });
        this.websocketsGateway.broadcastToConversation(
          conversation.id,
          "new-message",
          {
            id: messageId,
            direction: "INCOMING",
            senderType: "CUSTOMER",
            content,
            createdAt: timestamp,
          },
        );

        // Automated response: auto-reply keyword match, else AI generation
        if (
          !routedToHuman &&
          conversation.mode === "AI" &&
          content &&
          message.type === "text"
        ) {
          this.handleAutomatedResponse(
            conversation.id,
            businessId,
            phoneNumber,
            content,
            whatsappAccount,
          ).catch((error) =>
            this.logger.error("Automated response failed", error),
          );
        }

        this.logger.log(
          `Message processed: ${messageId} for conversation: ${conversation.id}`,
        );
      }
    } catch (error) {
      this.logger.error("Error processing message event", error);
    }
  }

  private async handleAutomatedResponse(
    conversationId: string,
    businessId: string,
    phoneNumber: string,
    content: string,
    account: {
      phoneNumberId: string;
      accessToken: string;
      apiVersion: string;
    },
  ) {
    try {
      let replyText: string | null = null;

      const autoReply = await this.autoRepliesService.findMatchingReply(
        businessId,
        content,
      );

      if (autoReply) {
        replyText = autoReply.response;
        this.logger.log(
          `Auto-reply matched for conversation ${conversationId}`,
        );
      } else {
        const plan = await this.billingService.getPlanLimits(businessId);
        if (!plan?.aiRepliesEnabled) {
          this.logger.log(
            `AI replies disabled for business ${businessId} plan ${plan?.key}; skipping AI response`,
          );
          return;
        }
        replyText = await this.aiService.generateAutoResponse(
          businessId,
          conversationId,
          content,
        );
      }

      if (!replyText || !replyText.trim()) {
        return;
      }

      const credentials = {
        phoneNumberId: account.phoneNumberId,
        accessToken: account.accessToken,
        apiVersion: account.apiVersion,
      };

      const response = await this.whatsappService.sendTextMessage(
        phoneNumber,
        replyText,
        credentials,
      );

      const providerMessageId = response.messages?.[0]?.id;
      const sentAt = new Date();

      const outgoingMessage = await this.prisma.message.create({
        data: {
          conversationId,
          direction: "OUTGOING",
          senderType: "AI",
          content: replyText,
          status: "SENT",
          providerMessageId,
          sentAt,
        },
      });

      await markFirstResponse(this.prisma, conversationId);

      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: sentAt },
      });

      const payload = {
        id: outgoingMessage.id,
        direction: "OUTGOING",
        senderType: "AI",
        content: replyText,
        status: "SENT",
        createdAt: sentAt,
      };

      this.websocketsGateway.broadcastToBusiness(businessId, "new-message", {
        conversationId,
        message: payload,
      });
      this.websocketsGateway.broadcastToConversation(
        conversationId,
        "new-message",
        payload,
      );

      this.logger.log(
        `Automated response sent for conversation ${conversationId}`,
      );
    } catch (error) {
      this.logger.error(
        `Automated response failed for conversation ${conversationId}`,
        error,
      );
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
