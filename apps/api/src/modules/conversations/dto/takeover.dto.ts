import { IsString, IsOptional } from 'class-validator';

export class TakeoverDto {
  @IsString()
  @IsOptional()
  escalationReason?: string;
}
