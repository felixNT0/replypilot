import { IsEmail, IsIn, IsOptional } from "class-validator";

const INVITABLE_ROLES = ["AGENT", "ADMIN"] as const;

export class CreateInviteDto {
  @IsEmail()
  email: string;

  @IsIn(INVITABLE_ROLES)
  @IsOptional()
  role?: string;
}
