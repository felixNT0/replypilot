import { IsInt, IsOptional, IsString } from "class-validator";

export class CreateRoutingRuleDto {
  @IsString()
  name: string;

  @IsString()
  condition: string;

  @IsString()
  @IsOptional()
  keywords?: string;

  @IsString()
  action: string;

  @IsInt()
  @IsOptional()
  priority?: number;
}
