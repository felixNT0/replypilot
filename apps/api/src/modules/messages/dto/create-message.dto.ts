import { IsString, IsEnum, IsOptional } from 'class-validator';

enum MessageDirection {
  INCOMING = 'INCOMING',
  OUTGOING = 'OUTGOING',
}

enum SenderType {
  CUSTOMER = 'CUSTOMER',
  AI = 'AI',
  HUMAN = 'HUMAN',
}

export class CreateMessageDto {
  @IsString()
  conversationId: string;

  @IsEnum(MessageDirection)
  direction: MessageDirection;

  @IsEnum(SenderType)
  senderType: SenderType;

  @IsString()
  content: string;

  @IsString()
  @IsOptional()
  providerMessageId?: string;

  @IsOptional()
  metadata?: any;
}
