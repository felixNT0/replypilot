import { IsDateString, IsIn, IsOptional } from "class-validator";

export class UpdateDataRequestDto {
  @IsIn(["PENDING", "PROCESSING", "COMPLETED", "FAILED"])
  @IsOptional()
  status?: string;

  @IsDateString()
  @IsOptional()
  completedAt?: string;
}
