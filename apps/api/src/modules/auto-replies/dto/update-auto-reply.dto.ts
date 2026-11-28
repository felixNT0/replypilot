import { IsBoolean, IsOptional, IsString } from "class-validator";

export class UpdateAutoReplyDto {
  @IsString()
  @IsOptional()
  keyword?: string;

  @IsString()
  @IsOptional()
  response?: string;

  @IsString()
  @IsOptional()
  matchType?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
