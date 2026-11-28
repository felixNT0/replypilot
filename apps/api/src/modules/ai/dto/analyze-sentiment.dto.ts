import { IsString } from "class-validator";

export class AnalyzeSentimentDto {
  @IsString()
  businessId: string;

  @IsString()
  message: string;
}
