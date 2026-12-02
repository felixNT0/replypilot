import { ForbiddenException, Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { MailService } from "../../common/mail/mail.service";
import { InviteStatus, UserRole } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { BillingService } from "../billing/billing.service";
import { AuditService } from "../../common/audit/audit.service";
import { CreateInviteDto } from "./dto/create-invite.dto";
import { UpdateInviteDto } from "./dto/update-invite.dto";
import { verifyBusinessAccess } from "../../common/access/business-access";

@Injectable()
export class TeamService {
  private readonly logger = new Logger(TeamService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
    private readonly billingService: BillingService,
  ) {}

  async createInvite(businessId: string, userId: string, dto: CreateInviteDto) {
    await this.verifyAdminAccess(businessId, userId);

    const plan = await this.billingService.getPlanLimits(businessId);
    if (plan?.maxTeamMembers != null) {
      const members = await this.prisma.businessMember.count({
        where: { businessId },
      });
      if (members >= plan.maxTeamMembers) {
        throw new ForbiddenException(
          `Team member limit reached for the ${plan.displayName} plan (${plan.maxTeamMembers}). Upgrade to add more members.`,
        );
      }
    }

    if (dto.role === "OWNER") {
      throw new ForbiddenException("Cannot invite a new owner");
    }

    const invite = await this.prisma.teamInvite.create({
      data: {
        businessId,
        email: dto.email,
        role: (dto.role || "AGENT") as UserRole,
        status: "PENDING",
        invitedBy: userId,
      },
    });

    this.logger.log(`Team invite created: ${invite.id} for business: ${businessId}`);

    this.audit.log({
      userId,
      businessId,
      action: "team.invite.created",
      resource: "TeamInvite",
      resourceId: invite.id,
      metadata: { email: invite.email, role: invite.role },
    });

    this.sendInviteEmail(businessId, invite.email, invite.role).catch(
      (error) => this.logger.error("Failed to send invite email", error),
    );

    return invite;
  }

  private async sendInviteEmail(
    businessId: string,
    email: string,
    role: string,
  ) {
    const business = await this.prisma.business.findUnique({
      where: { id: businessId },
      select: { name: true },
    });

    const appUrl =
      this.configService.get<string>("FRONTEND_URL") ||
      "http://localhost:3000";
    const roleLabel = role.charAt(0) + role.slice(1).toLowerCase();

    await this.mailService.sendMail({
      to: email,
      subject: `You've been invited to ${business?.name || "a business"} on ReplyPilot`,
      text: [
        `You have been invited to join ${business?.name || "a business"} on ReplyPilot as a ${roleLabel}.`,
        ``,
        `Log in or create an account to accept the invite: ${appUrl}/login`,
        ``,
        `If you were not expecting this invite, you can ignore this email.`,
      ].join("\n"),
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #075E54;">You're invited to ReplyPilot</h2>
          <p>You have been invited to join <strong>${business?.name || "a business"}</strong> as a <strong>${roleLabel}</strong>.</p>
          <p><a href="${appUrl}/login" style="display: inline-block; background: #25D366; color: #fff; padding: 10px 20px; border-radius: 6px; text-decoration: none;">Accept Invite</a></p>
          <p style="color: #666; font-size: 12px;">If you weren't expecting this, you can ignore this email.</p>
        </div>
      `,
    });
  }

  async getInvites(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.teamInvite.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });
  }

  async updateInvite(inviteId: string, businessId: string, userId: string, dto: UpdateInviteDto) {
    await this.verifyAdminAccess(businessId, userId);

    if (dto.role === "OWNER") {
      throw new ForbiddenException("Cannot assign owner role via invite");
    }

    const invite = await this.prisma.teamInvite.update({
      where: { id: inviteId },
      data: {
        ...(dto.role !== undefined && { role: dto.role as UserRole }),
        ...(dto.status !== undefined && { status: dto.status as InviteStatus }),
      },
    });

    this.audit.log({
      userId,
      businessId,
      action: "team.invite.updated",
      resource: "TeamInvite",
      resourceId: inviteId,
      metadata: { status: invite.status, role: invite.role },
    });

    this.logger.log(`Team invite updated: ${inviteId}`);
    return invite;
  }

  async deleteInvite(inviteId: string, businessId: string, userId: string) {
    await this.verifyAdminAccess(businessId, userId);

    await this.prisma.teamInvite.delete({
      where: { id: inviteId },
    });

    this.audit.log({
      userId,
      businessId,
      action: "team.invite.deleted",
      resource: "TeamInvite",
      resourceId: inviteId,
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
    return verifyBusinessAccess(this.prisma, businessId, userId);
  }

  private async verifyAdminAccess(businessId: string, userId: string) {
    const membership = await this.verifyBusinessAccess(businessId, userId);

    if (membership.role !== "OWNER" && membership.role !== "ADMIN") {
      throw new ForbiddenException("Only owners and admins can manage invites");
    }

    return membership;
  }
}
