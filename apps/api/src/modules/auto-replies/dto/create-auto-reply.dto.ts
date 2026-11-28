import { IsOptional, IsString } from "class-validator";

export class CreateAutoReplyDto {
  @IsString()
  keyword: string;

  @IsString()
  response: string;

  @IsString()
  @IsOptional()
  matchType?: string;
}
