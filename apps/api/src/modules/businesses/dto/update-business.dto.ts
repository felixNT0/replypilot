import { IsString, IsOptional, IsInt, Min, Max } from 'class-validator';

export class UpdateBusinessDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  industry?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsString()
  @IsOptional()
  contactInfo?: string;

  @IsInt()
  @Min(1)
  @Max(1440)
  @IsOptional()
  slaResponseMinutes?: number;
}
