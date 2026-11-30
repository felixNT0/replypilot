import { IsBoolean, IsIn, IsOptional, IsString } from "class-validator";

export class UpdateAutoReplyDto {
  @IsString()
  @IsOptional()
  keyword?: string;

  @IsString()
  @IsOptional()
  response?: string;

  @IsIn(["exact", "contains", "startsWith"])
  @IsOptional()
  matchType?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
