import { IsArray, IsObject, IsOptional, IsString } from "class-validator";

export class GenerateResponseDto {
  @IsString()
  businessId: string;

  @IsString()
  conversationId: string;

  @IsString()
  customerMessage: string;

  @IsArray()
  @IsOptional()
  conversationHistory?: Array<{
    content: string;
    senderType: string;
    timestamp: string;
  }>;

  @IsObject()
  @IsOptional()
  businessKnowledge?: any;
}
