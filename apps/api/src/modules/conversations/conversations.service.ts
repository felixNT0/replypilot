import { ForbiddenException, Injectable, Logger, NotFoundException, BadRequestException } from "@nestjs/common";
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { CreateNoteDto } from './dto/create-note.dto';
import { TakeoverDto } from './dto/takeover.dto';
import { UpdateConversationDto } from './dto/update-conversation.dto';
import { verifyBusinessAccess } from "../../common/access/business-access";
import { WebsocketsGateway } from "../websockets/websockets.gateway";

@Injectable()
export class ConversationsService {
  private readonly logger = new Logger(ConversationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly websocketsGateway: WebsocketsGateway,
  ) {}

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

    // Round-robin: assign to the member with the fewest open conversations
    const assignee = await this.pickRoundRobinAssignee(businessId);
    if (assignee && !conversation.assignedToId) {
      await this.prisma.conversation.update({
        where: { id: conversation.id },
        data: { assignedToId: assignee },
      });
      conversation.assignedToId = assignee;
    }

    this.logger.log(`Conversation created: ${conversation.id} for business: ${businessId}`);

    return conversation;
  }

  /** Pick the business member with the fewest open assigned conversations. */
  async pickRoundRobinAssignee(businessId: string): Promise<string | null> {
    const members = await this.prisma.businessMember.findMany({
      where: { businessId },
      select: { userId: true },
    });
    if (members.length === 0) return null;

    const counts = await this.prisma.conversation.groupBy({
      by: ["assignedToId"],
      where: {
        businessId,
        status: "OPEN",
        assignedToId: { in: members.map((m) => m.userId) },
        deletedAt: null,
      },
      _count: { _all: true },
    });

    const load = new Map(counts.map((c) => [c.assignedToId, c._count._all]));
    let best: string | null = null;
    let bestLoad = Infinity;
    for (const m of members) {
      const n = load.get(m.userId) ?? 0;
      if (n < bestLoad) {
        bestLoad = n;
        best = m.userId;
      }
    }
    return best;
  }

  async exportConversation(
    conversationId: string,
    businessId: string,
    userId: string,
  ) {
    const conversation = await this.findById(conversationId, businessId, userId);
    return {
      exportedAt: new Date().toISOString(),
      conversation: {
        id: conversation.id,
        status: conversation.status,
        mode: conversation.mode,
        createdAt: conversation.createdAt,
        contact: conversation.contact,
        assignedTo: conversation.assignedTo,
      },
      messages: conversation.messages.map((m: any) => ({
        direction: m.direction,
        senderType: m.senderType,
        content: m.content,
        status: m.status,
        createdAt: m.createdAt,
      })),
    };
  }

  async recordCsat(
    conversationId: string,
    businessId: string,
    userId: string,
    rating: number,
  ) {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new BadRequestException("Rating must be an integer between 1 and 5");
    }
    await this.verifyBusinessAccess(businessId, userId);
    const conv = await this.prisma.conversation.findFirst({
      where: { id: conversationId, businessId, deletedAt: null },
      select: { id: true },
    });
    if (!conv) throw new NotFoundException("Conversation not found");

    return this.prisma.conversation.update({
      where: { id: conversationId },
      data: { csatRating: rating },
      select: { id: true, csatRating: true },
    });
  }

  async findByBusiness(businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const conversations = await this.prisma.conversation.findMany({
      where: { businessId, deletedAt: null },
      include: {
        contact: true,
        messages: {
          where: { deletedAt: null },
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
        _count: {
          select: { messages: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 200,
    });

    return conversations.map((c) => this.withSla(c));
  }

  async findById(conversationId: string, businessId: string, userId: string) {
    await this.verifyBusinessAccess(businessId, userId);

    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id: conversationId,
        businessId,
        deletedAt: null,
      },
      include: {
        contact: true,
        messages: {
          where: { deletedAt: null },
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

    return this.withSla(conversation);
  }

  private withSla<T extends {
    firstResponseAt: Date | null;
    lastCustomerMessageAt: Date | null;
    slaBreachedAt: Date | null;
  }>(conv: T) {
    const responseSeconds =
      conv.firstResponseAt && conv.lastCustomerMessageAt
        ? Math.max(
            0,
            Math.round(
              (conv.firstResponseAt.getTime() -
                conv.lastCustomerMessageAt.getTime()) /
                1000,
            ),
          )
        : null;
    return {
      ...conv,
      sla: {
        breached: !!conv.slaBreachedAt,
        responseSeconds,
      },
    };
  }

  async update(conversationId: string, businessId: string, userId: string, dto: UpdateConversationDto) {
    await this.verifyBusinessAccess(businessId, userId);

    const existing = await this.prisma.conversation.findFirst({
      where: { id: conversationId, businessId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException("Conversation not found");
    }

    const conversation = await this.prisma.conversation.update({
      where: { id: existing.id },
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

  async getNotes(conversationId: string, businessId: string, userId: string) {
    await this.verifyConversationAccess(conversationId, businessId, userId);

    return this.prisma.internalNote.findMany({
      where: { conversationId },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createNote(
    conversationId: string,
    businessId: string,
    userId: string,
    dto: CreateNoteDto,
  ) {
    await this.verifyConversationAccess(conversationId, businessId, userId);

    const note = await this.prisma.internalNote.create({
      data: {
        conversationId,
        authorId: userId,
        content: dto.content,
      },
      include: {
        author: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    this.logger.log(`Note created on conversation: ${conversationId}`);

    return note;
  }

  async deleteNote(
    conversationId: string,
    noteId: string,
    businessId: string,
    userId: string,
  ) {
    await this.verifyConversationAccess(conversationId, businessId, userId);

    const note = await this.prisma.internalNote.findFirst({
      where: { id: noteId, conversationId },
    });

    if (!note) {
      throw new NotFoundException('Note not found');
    }

    if (note.authorId !== userId) {
      throw new ForbiddenException('You can only delete your own notes');
    }

    await this.prisma.internalNote.delete({ where: { id: noteId } });

    return { message: 'Note deleted successfully' };
  }

  private async verifyConversationAccess(
    conversationId: string,
    businessId: string,
    userId: string,
  ) {
    await this.verifyBusinessAccess(businessId, userId);

    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, businessId, deletedAt: null },
      select: { id: true },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    return conversation;
  }


  async softDelete(
    conversationId: string,
    businessId: string,
    userId: string,
  ) {
    await this.verifyBusinessAccess(businessId, userId);

    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, businessId, deletedAt: null },
      select: { id: true },
    });
    if (!conversation) {
      throw new NotFoundException("Conversation not found");
    }

    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { deletedAt: new Date(), status: "RESOLVED" },
    });

    this.logger.log(`Conversation soft-deleted: ${conversationId}`);
    return { deleted: true };
  }

  async setTyping(
    conversationId: string,
    businessId: string,
    userId: string,
    active: boolean,
  ) {
    await this.verifyBusinessAccess(businessId, userId);

    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, businessId, deletedAt: null },
      select: { id: true },
    });
    if (!conversation) {
      throw new NotFoundException("Conversation not found");
    }

    if (active) {
      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: { typingById: userId, typingAt: new Date() },
      });
    } else {
      // Only clear if this user is the one typing
      await this.prisma.conversation.updateMany({
        where: { id: conversationId, typingById: userId },
        data: { typingById: null, typingAt: null },
      });
    }

    this.websocketsGateway.broadcastToBusiness(businessId, "conversation:typing", {
      conversationId,
      userId,
      active,
    });

    return { ok: true };
  }

  private async verifyBusinessAccess(businessId: string, userId: string) {
    return verifyBusinessAccess(this.prisma, businessId, userId);
  }
}
