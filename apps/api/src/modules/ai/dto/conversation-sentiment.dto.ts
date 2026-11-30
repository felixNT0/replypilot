import { IsInt, IsOptional, IsString, Max, Min } from "class-validator";

export class ConversationSentimentDto {
  @IsString()
  businessId: string;

  @IsInt()
  @IsOptional()
  @Min(1)
  @Max(50)
  limit?: number;
}
