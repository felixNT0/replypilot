import { IsIn, IsOptional, IsString, IsUrl } from "class-validator";

export class UpdateInteractiveDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsIn(["buttons", "list", "cta"])
  @IsOptional()
  type?: string;

  @IsString()
  @IsOptional()
  content?: string;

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
