import { IsEnum, IsString, IsOptional } from 'class-validator';

enum ConversationMode {
  AI = 'AI',
  HUMAN = 'HUMAN',
}

enum ConversationStatus {
  OPEN = 'OPEN',
  NEEDS_ATTENTION = 'NEEDS_ATTENTION',
  RESOLVED = 'RESOLVED',
}

export class UpdateConversationDto {
  @IsEnum(ConversationMode)
  @IsOptional()
  mode?: ConversationMode;

  @IsEnum(ConversationStatus)
  @IsOptional()
  status?: ConversationStatus;

  @IsString()
  @IsOptional()
  assignedToId?: string;

  @IsString()
  @IsOptional()
  escalationReason?: string;
}
