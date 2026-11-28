import { IsArray, IsOptional, IsString } from "class-validator";

export class CreateTemplateDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsString()
  content: string;

  @IsArray()
  @IsOptional()
  variables?: string[];
}
