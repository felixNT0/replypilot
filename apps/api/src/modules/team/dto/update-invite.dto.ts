import { IsIn, IsOptional } from "class-validator";

const INVITABLE_ROLES = ["AGENT", "ADMIN"] as const;
const INVITE_STATUSES = ["PENDING", "ACCEPTED", "DECLINED", "EXPIRED", "REVOKED"] as const;

export class UpdateInviteDto {
  @IsIn(INVITABLE_ROLES)
  @IsOptional()
  role?: string;

  @IsIn(INVITE_STATUSES)
  @IsOptional()
  status?: string;
}
