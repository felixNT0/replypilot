import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { BillingService } from '../billing/billing.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { verifyBusinessAccess } from "../../common/access/business-access";

@Injectable()
export class ContactsService {
  private readonly logger = new Logger(ContactsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly billing: BillingService,
  ) {}

  async create(businessId: string, userId: string, dto: CreateContactDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const plan = await this.billing.getPlanLimits(businessId);
    if (plan?.maxContacts != null) {
      const count = await this.prisma.contact.count({ where: { businessId } });
      if (count >= plan.maxContacts) {
        throw new ForbiddenException(
          `Contact limit reached for the ${plan.displayName} plan (${plan.maxContacts}). Upgrade your plan to add more.`,
        );
      }
    }

    const contact = await this.prisma.contact.create({
      data: {
        businessId,
        whatsappNumber: dto.whatsappNumber.replace(/\D/g, ''),
        name: dto.name,
        metadata: dto.metadata as Prisma.InputJsonValue,
      },
    });

    this.logger.log(`Contact created: ${contact.id} for business: ${businessId}`);

    return contact;
  }

  async findByBusiness(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.contact.findMany({
      where: { businessId },
      include: {
        conversations: {
          orderBy: { updatedAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 500,
    });
  }

  async findById(contactId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const contact = await this.prisma.contact.findFirst({
      where: {
        id: contactId,
        businessId,
      },
      include: {
        conversations: {
          orderBy: { updatedAt: 'desc' },
        },
      },
    });

    if (!contact) {
      throw new NotFoundException('Contact not found');
    }

    return contact;
  }

  async update(contactId: string, businessId: string, userId: string, dto: UpdateContactDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const contact = await this.prisma.contact.update({
      where: { id: contactId },
      data: dto,
    });

    this.logger.log(`Contact updated: ${contactId}`);

    return contact;
  }

  async search(businessId: string, userId: string, query: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.contact.findMany({
      where: {
        businessId,
        OR: [
          { name: { contains: query } },
          { whatsappNumber: { contains: query } },
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });
  }

  private async verifyBusinessAccess(businessId: string, userId: string) {
    return verifyBusinessAccess(this.prisma, businessId, userId);
  }
}
