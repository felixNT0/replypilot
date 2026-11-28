import { IsOptional, IsString } from "class-validator";

export class UpdateBroadcastDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  message?: string;

  @IsString()
  @IsOptional()
  audience?: string;

  @IsString()
  @IsOptional()
  scheduledAt?: string;
}
