import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { RoutingCondition } from "@prisma/client";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateRoutingRuleDto } from "./dto/create-routing-rule.dto";
import { EvaluateRoutingDto } from "./dto/evaluate-routing.dto";
import { UpdateRoutingRuleDto } from "./dto/update-routing-rule.dto";

@Injectable()
export class RoutingService {
  private readonly logger = new Logger(RoutingService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(businessId: string, userId: string, dto: CreateRoutingRuleDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const rule = await this.prisma.routingRule.create({
      data: {
        businessId,
        name: dto.name,
        condition: dto.condition as RoutingCondition,
        keywords: dto.keywords,
        action: dto.action,
        priority: dto.priority || 1,
        isActive: true,
      },
    });

    this.logger.log(`Routing rule created: ${rule.id} for business: ${businessId}`);
    return rule;
  }

  async findByBusiness(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.routingRule.findMany({
      where: { businessId },
      orderBy: { priority: "asc" },
    });
  }

  async findById(ruleId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const rule = await this.prisma.routingRule.findFirst({
      where: { id: ruleId, businessId },
    });

    if (!rule) {
      throw new NotFoundException("Routing rule not found");
    }

    return rule;
  }

  async update(ruleId: string, businessId: string, userId: string, dto: UpdateRoutingRuleDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const rule = await this.prisma.routingRule.update({
      where: { id: ruleId },
      data: {
        ...dto,
        ...(dto.condition !== undefined && {
          condition: dto.condition as RoutingCondition,
        }),
      },
    });

    this.logger.log(`Routing rule updated: ${ruleId}`);
    return rule;
  }

  async delete(ruleId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    await this.prisma.routingRule.delete({
      where: { id: ruleId },
    });

    this.logger.log(`Routing rule deleted: ${ruleId}`);
    return { message: "Routing rule deleted successfully" };
  }

  async evaluate(
    businessId: string,
    userId: string,
    dto: EvaluateRoutingDto,
  ): Promise<{
    matched: boolean;
    rule: any | null;
    assignee: { userId: string; email: string; role: string } | null;
  }> {
    await this.verifyBusinessAccess(businessId, userId);

    const rules = await this.prisma.routingRule.findMany({
      where: { businessId, isActive: true },
      orderBy: { priority: "asc" },
    });

    for (const rule of rules) {
      if (!this.ruleMatches(rule, dto.message, dto.language)) {
        continue;
      }

      const assignee = await this.resolveAssignee(businessId, rule.action);
      return { matched: true, rule, assignee };
    }

    return { matched: false, rule: null, assignee: null };
  }

  async applyToConversation(
    conversationId: string,
    businessId: string,
    messageContent: string,
  ) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, businessId },
    });

    if (
      !conversation ||
      conversation.assignedToId ||
      conversation.status === "RESOLVED"
    ) {
      return { applied: false };
    }

    const rules = await this.prisma.routingRule.findMany({
      where: { businessId, isActive: true },
      orderBy: { priority: "asc" },
    });

    for (const rule of rules) {
      if (!this.ruleMatches(rule, messageContent)) {
        continue;
      }

      const assignee = await this.resolveAssignee(businessId, rule.action);
      if (!assignee) {
        continue;
      }

      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: {
          assignedToId: assignee.userId,
          mode: "HUMAN",
        },
      });

      this.logger.log(
        `Conversation ${conversationId} routed to ${assignee.email} by rule "${rule.name}"`,
      );

      return { applied: true, rule, assignee };
    }

    return { applied: false };
  }

  private ruleMatches(
    rule: { condition: string; keywords?: string | null },
    content: string,
    language?: string,
  ): boolean {
    const condition = (rule.condition || "keyword").toLowerCase();
    const keywords = (rule.keywords || "")
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);

    if (condition === "always" || condition === "default") {
      return true;
    }

    if (condition === "language") {
      if (language && keywords.includes(language.toLowerCase())) {
        return true;
      }
      const lower = content.toLowerCase();
      return keywords.some((k) => lower.includes(k));
    }

    // "keyword" and any other condition with keywords fall back to keyword matching
    if (keywords.length === 0) {
      return false;
    }

    const lower = content.toLowerCase();
    return keywords.some((k) => lower.includes(k));
  }

  private async resolveAssignee(
    businessId: string,
    action: string,
  ): Promise<{ userId: string; email: string; role: string } | null> {
    const normalized = (action || "").toLowerCase();
    let role: "OWNER" | "ADMIN" | "AGENT" = "AGENT";

    if (normalized.includes("owner")) {
      role = "OWNER";
    } else if (normalized.includes("admin")) {
      role = "ADMIN";
    }

    let members = await this.prisma.businessMember.findMany({
      where: { businessId, role },
      include: { user: { select: { id: true, email: true } } },
    });

    if (members.length === 0 && role !== "AGENT") {
      members = await this.prisma.businessMember.findMany({
        where: { businessId },
        include: { user: { select: { id: true, email: true } } },
      });
    }

    if (members.length === 0) {
      return null;
    }

    // Load-balance: assign to the member with the fewest open conversations
    const workloads = await Promise.all(
      members.map(async (m) => ({
        member: m,
        openCount: await this.prisma.conversation.count({
          where: {
            businessId,
            assignedToId: m.userId,
            status: { not: "RESOLVED" },
          },
        }),
      })),
    );

    workloads.sort((a, b) => a.openCount - b.openCount);
    const best = workloads[0].member;

    return {
      userId: best.userId,
      email: best.user.email,
      role: best.role,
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
      throw new NotFoundException("Business not found or access denied");
    }

    return membership;
  }
}
