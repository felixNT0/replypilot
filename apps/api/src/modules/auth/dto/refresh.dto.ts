import { IsOptional, IsString } from "class-validator";

export class RefreshDto {
  // Optional: browser clients authenticate via the httpOnly
  // refresh_token cookie; non-browser clients may pass it in the body.
  @IsOptional()
  @IsString()
  refreshToken?: string;
}
