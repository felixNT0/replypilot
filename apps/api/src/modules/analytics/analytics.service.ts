import {
    ForbiddenException,
    Injectable,
    Logger
} from "@nestjs/common";
import { PrismaService } from "../../common/prisma/prisma.service";

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getOverview(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalContacts,
      totalConversations,
      openConversations,
      needsAttention,
      resolvedConversations,
      totalMessages,
      messagesLast30Days,
      outgoingMessages,
      incomingMessages,
      aiModeConversations,
      humanModeConversations,
    ] = await Promise.all([
      this.prisma.contact.count({ where: { businessId } }),
      this.prisma.conversation.count({ where: { businessId } }),
      this.prisma.conversation.count({
        where: { businessId, status: "OPEN" },
      }),
      this.prisma.conversation.count({
        where: { businessId, status: "NEEDS_ATTENTION" },
      }),
      this.prisma.conversation.count({
        where: { businessId, status: "RESOLVED" },
      }),
      this.prisma.message.count({
        where: { conversation: { businessId } },
      }),
      this.prisma.message.count({
        where: {
          conversation: { businessId },
          createdAt: { gte: thirtyDaysAgo },
        },
      }),
      this.prisma.message.count({
        where: {
          conversation: { businessId },
          direction: "OUTGOING",
        },
      }),
      this.prisma.message.count({
        where: {
          conversation: { businessId },
          direction: "INCOMING",
        },
      }),
      this.prisma.conversation.count({
        where: { businessId, mode: "AI" },
      }),
      this.prisma.conversation.count({
        where: { businessId, mode: "HUMAN" },
      }),
    ]);

    const [messagesByDay, avgResponseTimeMinutes, recentConversations, topContactsRaw] =
      await Promise.all([
        this.messagesByDay(businessId, 30),
        this.averageResponseTime(businessId),
        this.prisma.conversation.findMany({
          where: { businessId, createdAt: { gte: sevenDaysAgo } },
          select: { id: true },
        }),
        this.prisma.$queryRaw<
          Array<{
            id: string;
            name: string | null;
            whatsappNumber: string;
            msg_count: bigint;
          }>
        >`
          SELECT c.id, c.name, c."whatsappNumber", COUNT(m.id) AS msg_count
          FROM "Contact" c
          JOIN "Conversation" cv ON cv."contactId" = c.id
          JOIN "Message" m ON m."conversationId" = cv.id
          WHERE c."businessId" = ${businessId}
          GROUP BY c.id, c.name, c."whatsappNumber"
          ORDER BY msg_count DESC
          LIMIT 5
        `,
      ]);

    const topContacts = topContactsRaw.map((c) => ({
      name: c.name || c.whatsappNumber,
      messageCount: Number(c.msg_count),
    }));

    const aiResponseRate =
      aiModeConversations + humanModeConversations > 0
        ? Math.round(
            (aiModeConversations /
              (aiModeConversations + humanModeConversations)) *
              100,
          )
        : 0;

    return {
      totals: {
        contacts: totalContacts,
        conversations: totalConversations,
        messages: totalMessages,
        messagesLast30Days,
        newConversationsLast7Days: recentConversations.length,
      },
      conversations: {
        open: openConversations,
        needsAttention,
        resolved: resolvedConversations,
        aiMode: aiModeConversations,
        humanMode: humanModeConversations,
        aiResponseRate,
      },
      messages: {
        incoming: incomingMessages,
        outgoing: outgoingMessages,
        byDay: messagesByDay,
      },
      avgResponseTimeMinutes,
      topContacts,
    };
  }

  private async messagesByDay(businessId: string, days: number) {
    const start = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rows = await this.prisma.$queryRaw<
      Array<{ day: Date; count: bigint }>
    >`
      SELECT date_trunc('day', m."createdAt") AS day, COUNT(*) AS count
      FROM "Message" m
      JOIN "Conversation" c ON c.id = m."conversationId"
      WHERE c."businessId" = ${businessId}
        AND m."createdAt" >= ${start}
      GROUP BY day
      ORDER BY day ASC
    `;

    return rows.map((r) => ({
      date: r.day.toISOString().split("T")[0],
      count: Number(r.count),
    }));
  }

  private async averageResponseTime(businessId: string) {
    // Average minutes between an incoming message and the next outgoing message
    const result = await this.prisma.$queryRaw<
      Array<{ avg_minutes: number | null }>
    >`
      WITH pairs AS (
        SELECT
          i."createdAt" AS incoming_at,
          (
            SELECT MIN(o."createdAt")
            FROM "Message" o
            WHERE o."conversationId" = i."conversationId"
              AND o.direction = 'OUTGOING'
              AND o."createdAt" > i."createdAt"
          ) AS outgoing_at
        FROM "Message" i
        JOIN "Conversation" c ON c.id = i."conversationId"
        WHERE c."businessId" = ${businessId}
          AND i.direction = 'INCOMING'
          AND i."createdAt" >= NOW() - INTERVAL '30 days'
      )
      SELECT AVG(EXTRACT(EPOCH FROM (outgoing_at - incoming_at)) / 60) AS avg_minutes
      FROM pairs
      WHERE outgoing_at IS NOT NULL
    `;

    const avg = result[0]?.avg_minutes;
    return avg === null || avg === undefined ? null : Math.round(avg * 10) / 10;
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
