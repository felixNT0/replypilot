import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ConversationsService } from './conversations.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { CreateNoteDto } from './dto/create-note.dto';
import { TakeoverDto } from './dto/takeover.dto';
import { UpdateConversationDto } from './dto/update-conversation.dto';

@ApiTags('conversations')
@Controller('businesses/:businessId/conversations')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new conversation' })
  async create(
    @Param('businessId') businessId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateConversationDto,
  ) {
    return this.conversationsService.create(businessId, userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all conversations for a business' })
  async getConversations(
    @Param('businessId') businessId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.conversationsService.findByBusiness(businessId, userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get conversation by ID' })
  async getConversation(
    @Param('businessId') businessId: string,
    @Param('id') conversationId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.conversationsService.findById(conversationId, businessId, userId);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update conversation' })
  async updateConversation(
    @Param('businessId') businessId: string,
    @Param('id') conversationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateConversationDto,
  ) {
    return this.conversationsService.update(conversationId, businessId, userId, dto);
  }

  @Get(':id/export')
  @ApiOperation({ summary: 'Export conversation as JSON' })
  async export(
    @Param('businessId') businessId: string,
    @Param('id') conversationId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.conversationsService.exportConversation(
      conversationId,
      businessId,
      userId,
    );
  }

  @Post(':id/csat')
  @ApiOperation({ summary: 'Record a CSAT rating (1-5)' })
  async csat(
    @Param('businessId') businessId: string,
    @Param('id') conversationId: string,
    @CurrentUser('id') userId: string,
    @Body() body: { rating: number },
  ) {
    return this.conversationsService.recordCsat(
      conversationId,
      businessId,
      userId,
      Number(body?.rating),
    );
  }

  @Post(':id/typing')
  @ApiOperation({ summary: 'Signal typing state for collision detection' })
  async typing(
    @Param('businessId') businessId: string,
    @Param('id') conversationId: string,
    @CurrentUser('id') userId: string,
    @Body() body: { active: boolean },
  ) {
    return this.conversationsService.setTyping(
      conversationId,
      businessId,
      userId,
      !!body?.active,
    );
  }

  @Post(':id/takeover')
  @ApiOperation({ summary: 'Take over conversation (human takeover)' })
  async takeover(
    @Param('businessId') businessId: string,
    @Param('id') conversationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: TakeoverDto,
  ) {
    return this.conversationsService.takeover(conversationId, businessId, userId, dto);
  }

  @Post(':id/resume-ai')
  @ApiOperation({ summary: 'Resume AI for conversation' })
  async resumeAi(
    @Param('businessId') businessId: string,
    @Param('id') conversationId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.conversationsService.resumeAi(conversationId, businessId, userId);
  }

  @Get(':id/notes')
  @ApiOperation({ summary: 'Get internal notes for a conversation' })
  async getNotes(
    @Param('businessId') businessId: string,
    @Param('id') conversationId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.conversationsService.getNotes(conversationId, businessId, userId);
  }

  @Post(':id/notes')
  @ApiOperation({ summary: 'Add an internal note to a conversation' })
  async createNote(
    @Param('businessId') businessId: string,
    @Param('id') conversationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateNoteDto,
  ) {
    return this.conversationsService.createNote(conversationId, businessId, userId, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a conversation' })
  async remove(
    @Param('businessId') businessId: string,
    @Param('id') conversationId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.conversationsService.softDelete(conversationId, businessId, userId);
  }

  @Delete(':id/notes/:noteId')
  @ApiOperation({ summary: 'Delete an internal note' })
  async deleteNote(
    @Param('businessId') businessId: string,
    @Param('id') conversationId: string,
    @Param('noteId') noteId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.conversationsService.deleteNote(conversationId, noteId, businessId, userId);
  }
}
