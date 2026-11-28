import { IsOptional, IsString } from "class-validator";

export class UpdateInteractiveDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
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

  @IsString()
  @IsOptional()
  ctaUrl?: string;

  @IsString()
  @IsOptional()
  ctaTitle?: string;
}
