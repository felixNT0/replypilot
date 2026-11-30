import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from "../../common/audit/audit.service";
import { CreateBusinessDto } from './dto/create-business.dto';
import { UpdateBusinessDto } from './dto/update-business.dto';
import { verifyBusinessAccess } from "../../common/access/business-access";

@Injectable()
export class BusinessesService {
  private readonly logger = new Logger(BusinessesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(userId: string, dto: CreateBusinessDto) {
    const business = await this.prisma.business.create({
      data: {
        ...dto,
        members: {
          create: {
            userId,
            role: 'OWNER',
          },
        },
      },
    });

    this.logger.log(`Business created: ${business.id} by user: ${userId}`);

    return business;
  }

  async findById(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.business.findUnique({
      where: { id: businessId },
      include: {
        members: {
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
        },
      },
    });
  }

  async update(businessId: string, userId: string, dto: UpdateBusinessDto) {
    this.audit.log({
      userId,
      businessId,
      action: "business.updated",
      resource: "Business",
      resourceId: businessId,
      metadata: { fields: Object.keys(dto) },
    });
    await this.verifyBusinessAccess(businessId, userId);

    const business = await this.prisma.business.update({
      where: { id: businessId },
      data: dto,
    });

    this.logger.log(`Business updated: ${businessId} by user: ${userId}`);

    return business;
  }

  async getUserBusinesses(userId: string) {
    const memberships = await this.prisma.businessMember.findMany({
      where: { userId },
      include: {
        business: true,
      },
    });

    return memberships.map((m) => m.business);
  }

  private async verifyBusinessAccess(businessId: string, userId: string) {
    return verifyBusinessAccess(this.prisma, businessId, userId);
  }
}
