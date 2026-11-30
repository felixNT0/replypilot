import { IsIn, IsOptional, IsString, IsUrl, MaxLength } from "class-validator";

export class SendMediaMessageDto {
  @IsUrl({ require_tld: false })
  mediaUrl: string;

  @IsIn(["image", "video", "audio", "document"])
  type: "image" | "video" | "audio" | "document";

  @IsString()
  @IsOptional()
  @MaxLength(1024)
  caption?: string;

  @IsString()
  @IsOptional()
  filename?: string;
}
