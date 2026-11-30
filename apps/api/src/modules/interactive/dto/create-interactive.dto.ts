import { IsIn, IsOptional, IsString, IsUrl } from "class-validator";

export class CreateInteractiveDto {
  @IsString()
  name: string;

  @IsIn(["buttons", "list", "cta"])
  type: string;

  @IsString()
  content: string;

  @IsString()
  @IsOptional()
  buttons?: string;

  @IsString()
  @IsOptional()
  listItems?: string;

  @IsUrl({ require_tld: false })
  @IsOptional()
  ctaUrl?: string;

  @IsString()
  @IsOptional()
  ctaTitle?: string;
}
