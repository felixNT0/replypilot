import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";

export class SendMediaMessageDto {
  @IsString()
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
