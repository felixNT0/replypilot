import { IsIn, IsOptional, IsString } from "class-validator";

export class CreateAutoReplyDto {
  @IsString()
  keyword: string;

  @IsString()
  response: string;

  @IsIn(["exact", "contains", "startsWith"])
  @IsOptional()
  matchType?: string;
}
