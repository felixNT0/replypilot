import { IsOptional, IsString } from "class-validator";

export class CreateInteractiveDto {
  @IsString()
  name: string;

  @IsString()
  type: string;

  @IsString()
  content: string;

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
