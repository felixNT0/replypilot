import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateInviteDto } from "./dto/create-invite.dto";
import { UpdateInviteDto } from "./dto/update-invite.dto";

@Injectable()
export class TeamService {
  private readonly logger = new Logger(TeamService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createInvite(businessId: string, userId: string, dto: CreateInviteDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const invite = await this.prisma.teamInvite.create({
      data: {
        businessId,
        email: dto.email,
        role: dto.role || "AGENT",
        status: "PENDING",
        invitedBy: userId,
      },
    });

    this.logger.log(`Team invite created: ${invite.id} for business: ${businessId}`);
    return invite;
  }

  async getInvites(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.teamInvite.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });
  }

  async updateInvite(inviteId: string, businessId: string, userId: string, dto: UpdateInviteDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const invite = await this.prisma.teamInvite.update({
      where: { id: inviteId },
      data: dto,
    });

    this.logger.log(`Team invite updated: ${inviteId}`);
    return invite;
  }

  async deleteInvite(inviteId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    await this.prisma.teamInvite.delete({
      where: { id: inviteId },
    });

    this.logger.log(`Team invite deleted: ${inviteId}`);
    return { message: "Invite deleted successfully" };
  }

  async getMembers(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.businessMember.findMany({
      where: { businessId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });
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
