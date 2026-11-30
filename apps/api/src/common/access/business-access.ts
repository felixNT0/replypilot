import { NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

/**
 * Returns the user's membership for a business, or throws
 * NotFoundException if the user is not a member.
 * Use this in services to enforce tenant isolation.
 */
export async function verifyBusinessAccess(
  prisma: PrismaService,
  businessId: string,
  userId: string,
) {
  const membership = await prisma.businessMember.findUnique({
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
