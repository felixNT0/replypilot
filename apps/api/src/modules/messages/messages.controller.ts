import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateMessageDto } from './dto/create-message.dto';
import { SendMediaMessageDto } from './dto/send-media-message.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { MessagesService } from './messages.service';

@ApiTags('messages')
@Controller('businesses/:businessId/conversations/:conversationId/messages')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new message' })
  async create(
    @Param('businessId') businessId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateMessageDto,
  ) {
    return this.messagesService.create(businessId, userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all messages for a conversation' })
  async getMessages(
    @Param('businessId') businessId: string,
    @Param('conversationId') conversationId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.messagesService.findByConversation(conversationId, businessId, userId);
  }

  @Post('send')
  @ApiOperation({ summary: 'Send a message via WhatsApp' })
  async sendMessage(
    @Param('businessId') businessId: string,
    @Param('conversationId') conversationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.messagesService.sendMessage(conversationId, businessId, userId, dto);
  }

  @Post('send-media')
  @ApiOperation({ summary: 'Send a media message via WhatsApp' })
  async sendMediaMessage(
    @Param('businessId') businessId: string,
    @Param('conversationId') conversationId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: SendMediaMessageDto,
  ) {
    return this.messagesService.sendMediaMessage(conversationId, businessId, userId, dto);
  }
}
