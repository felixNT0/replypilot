import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateRoutingRuleDto } from "./dto/create-routing-rule.dto";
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
        condition: dto.condition,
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
      data: dto,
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
