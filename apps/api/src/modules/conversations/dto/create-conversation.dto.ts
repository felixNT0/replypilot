import { IsEnum, IsOptional, IsString } from "class-validator";

enum ConversationMode {
  AI = "AI",
  HUMAN = "HUMAN",
}

enum ConversationStatus {
  OPEN = "OPEN",
  NEEDS_ATTENTION = "NEEDS_ATTENTION",
  RESOLVED = "RESOLVED",
}

export class CreateConversationDto {
  @IsString()
  contactId: string;

  @IsEnum(ConversationMode)
  @IsOptional()
  mode?: ConversationMode;

  @IsEnum(ConversationStatus)
  @IsOptional()
  status?: ConversationStatus;
}
