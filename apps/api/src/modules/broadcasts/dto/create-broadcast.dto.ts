import { IsOptional, IsString } from "class-validator";

export class CreateBroadcastDto {
  @IsString()
  name: string;

  @IsString()
  message: string;

  @IsString()
  @IsOptional()
  audience?: string;

  @IsString()
  @IsOptional()
  scheduledAt?: string;
}
