import { IsOptional, IsString } from "class-validator";

export class EvaluateRoutingDto {
  @IsString()
  message: string;

  @IsString()
  @IsOptional()
  language?: string;
}
