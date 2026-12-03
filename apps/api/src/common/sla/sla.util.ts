import { Prisma, PrismaClient } from "@prisma/client";

type Db = PrismaClient | Prisma.TransactionClient;

const DEFAULT_SLA_MINUTES = 15;

/**
 * Record the first outbound response to a conversation and flag SLA
 * breaches. Called whenever an OUTGOING message is created — the
 * response clock stops at first response, and if the customer waited
 * longer than the business's slaResponseMinutes the conversation is
 * permanently marked breached.
 */
export async function markFirstResponse(db: Db, conversationId: string) {
  const conv = await db.conversation.findUnique({
    where: { id: conversationId },
    select: {
      firstResponseAt: true,
      lastCustomerMessageAt: true,
      businessId: true,
    },
  });

  if (!conv || conv.firstResponseAt || !conv.lastCustomerMessageAt) {
    return;
  }

  const business = await db.business.findUnique({
    where: { id: conv.businessId },
    select: { slaResponseMinutes: true },
  });

  const now = new Date();
  const limitMs = (business?.slaResponseMinutes ?? DEFAULT_SLA_MINUTES) * 60_000;
  const breached =
    now.getTime() - conv.lastCustomerMessageAt.getTime() > limitMs;

  await db.conversation.update({
    where: { id: conversationId },
    data: {
      firstResponseAt: now,
      ...(breached ? { slaBreachedAt: now } : {}),
    },
  });
}
