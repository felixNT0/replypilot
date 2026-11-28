import { IsOptional, IsString } from "class-validator";

export class UpdateDataRequestDto {
  @IsString()
  @IsOptional()
  status?: string;

  @IsString()
  @IsOptional()
  completedAt?: string;
}
