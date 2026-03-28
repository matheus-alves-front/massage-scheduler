import { IsDateString, IsOptional, IsString } from 'class-validator';

export class CreateManualBlockDto {
  @IsDateString()
  startAt!: string;

  @IsDateString()
  endAt!: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

