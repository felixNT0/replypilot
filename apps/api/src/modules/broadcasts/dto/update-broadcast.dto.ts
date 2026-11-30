import { IsIn, IsOptional, IsString } from "class-validator";

export class UpdateBroadcastDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  message?: string;

  @IsIn(["all", "vip", "subscribers", "inactive"])
  @IsOptional()
  audience?: string;

  @IsString()
  @IsOptional()
  scheduledAt?: string;
}
