import { Injectable, ForbiddenException, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { UpdateConversationDto } from './dto/update-conversation.dto';
import { TakeoverDto } from './dto/takeover.dto';

@Injectable()
export class ConversationsService {
  private readonly logger = new Logger(ConversationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(businessId: string, userId: string, dto: CreateConversationDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const conversation = await this.prisma.conversation.create({
      data: {
        businessId,
        ...dto,
      },
      include: {
        contact: true,
        messages: true,
      },
    });

    this.logger.log(`Conversation created: ${conversation.id} for business: ${businessId}`);

    return conversation;
  }

  async findByBusiness(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    return this.prisma.conversation.findMany({
      where: { businessId },
      include: {
        contact: true,
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        assignedTo: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findById(conversationId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id: conversationId,
        businessId,
      },
      include: {
        contact: true,
        messages: {
          orderBy: { createdAt: 'asc' },
        },
        assignedTo: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    return conversation;
  }

  async update(conversationId: string, businessId: string, userId: string, dto: UpdateConversationDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const conversation = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: dto,
      include: {
        contact: true,
        assignedTo: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    this.logger.log(`Conversation updated: ${conversationId}`);

    return conversation;
  }

  async takeover(conversationId: string, businessId: string, userId: string, dto: TakeoverDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const conversation = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: {
        mode: 'HUMAN',
        assignedToId: userId,
        humanTakeoverAt: new Date(),
        escalationReason: dto.escalationReason,
      },
      include: {
        contact: true,
        assignedTo: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    this.logger.log(`Conversation taken over: ${conversationId} by user: ${userId}`);

    return conversation;
  }

  async resumeAi(conversationId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const conversation = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: {
        mode: 'AI',
        aiResumedAt: new Date(),
        assignedToId: null,
      },
      include: {
        contact: true,
        assignedTo: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    this.logger.log(`AI resumed for conversation: ${conversationId}`);

    return conversation;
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
      throw new ForbiddenException('You do not have access to this business');
    }

    return membership;
  }
}
