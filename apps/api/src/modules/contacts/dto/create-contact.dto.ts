import { IsString, IsOptional } from 'class-validator';

export class CreateContactDto {
  @IsString()
  whatsappNumber: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsOptional()
  metadata?: any;
}
