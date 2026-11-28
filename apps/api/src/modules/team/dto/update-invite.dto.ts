import { IsOptional, IsString } from "class-validator";

export class UpdateInviteDto {
  @IsString()
  @IsOptional()
  role?: string;

  @IsString()
  @IsOptional()
  status?: string;
}
