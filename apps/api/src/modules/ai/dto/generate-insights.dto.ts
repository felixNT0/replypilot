import { IsString } from "class-validator";

export class GenerateInsightsDto {
  @IsString()
  businessId: string;
}
