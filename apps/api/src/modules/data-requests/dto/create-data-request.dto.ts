import { IsString } from "class-validator";

export class CreateDataRequestDto {
  @IsString()
  type: string;

  @IsString()
  contactId: string;

  @IsString()
  contactName: string;
}
