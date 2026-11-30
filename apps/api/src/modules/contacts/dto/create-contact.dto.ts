import { IsObject, IsOptional, IsString, Matches } from 'class-validator';

export class CreateContactDto {
  @IsString()
  @Matches(/^\+?[1-9]\d{6,14}$/, { message: 'whatsappNumber must be a valid phone number (e.g. +15551234567)' })
  whatsappNumber: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, unknown>;
}
