import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../common/prisma/prisma.service";
import { CreateTemplateDto } from "./dto/create-template.dto";
import { UpdateTemplateDto } from "./dto/update-template.dto";

@Injectable()
export class TemplatesService {
  private readonly logger = new Logger(TemplatesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(businessId: string, userId: string, dto: CreateTemplateDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const template = await this.prisma.messageTemplate.create({
      data: {
        businessId,
        name: dto.name,
        category: dto.category,
        content: dto.content,
        variables: dto.variables,
        isActive: true,
      },
    });

    this.logger.log(`Template created: ${template.id} for business: ${businessId}`);
    return template;
  }

  async findByBusiness(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.messageTemplate.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });
  }

  async findById(templateId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const template = await this.prisma.messageTemplate.findFirst({
      where: { id: templateId, businessId },
    });

    if (!template) {
      throw new NotFoundException("Template not found");
    }

    return template;
  }

  async update(templateId: string, businessId: string, userId: string, dto: UpdateTemplateDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const template = await this.prisma.messageTemplate.update({
      where: { id: templateId },
      data: dto,
    });

    this.logger.log(`Template updated: ${templateId}`);
    return template;
  }

  async delete(templateId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    await this.prisma.messageTemplate.delete({
      where: { id: templateId },
    });

    this.logger.log(`Template deleted: ${templateId}`);
    return { message: "Template deleted successfully" };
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
