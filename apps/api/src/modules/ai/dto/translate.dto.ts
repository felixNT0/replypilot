import { IsString } from "class-validator";

export class TranslateDto {
  @IsString()
  businessId: string;

  @IsString()
  text: string;

  @IsString()
  sourceLanguage: string;

  @IsString()
  targetLanguage: string;
}
