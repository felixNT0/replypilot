import { IsString } from "class-validator";

export class SendInteractiveDto {
  @IsString()
  conversationId: string;
}
