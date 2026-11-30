import { IsDateString, IsIn, IsOptional, IsString, MaxLength } from "class-validator";

export class CreateBroadcastDto {
  @IsString()
  name: string;

  @IsString()
  @MaxLength(4096)
  message: string;

  @IsIn(["all", "vip", "subscribers", "inactive"])
  @IsOptional()
  audience?: string;

  @IsDateString()
  @IsOptional()
  scheduledAt?: string;
}
