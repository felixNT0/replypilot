import { IsInt, IsString } from "class-validator";

export class UploadMediaDto {
  @IsString()
  name: string;

  @IsString()
  type: string;

  @IsInt()
  size: number;

  @IsString()
  url: string;
}
