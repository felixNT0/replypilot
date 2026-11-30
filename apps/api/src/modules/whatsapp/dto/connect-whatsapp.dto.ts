import { IsBoolean, IsOptional, IsString, MinLength } from "class-validator";

export class ConnectWhatsAppDto {
  @IsString()
  @MinLength(1)
  phoneNumberId: string;

  @IsString()
  @MinLength(1)
  businessAccountId: string;

  @IsString()
  @IsOptional()
  accessToken?: string;

  @IsString()
  @IsOptional()
  verifyToken?: string;

  @IsString()
  @IsOptional()
  appSecret?: string;

  @IsString()
  @IsOptional()
  apiVersion?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
