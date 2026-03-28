import { IsIn, IsOptional, IsString, Matches } from 'class-validator';

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export class CreateAvailabilityExceptionDto {
  @IsString()
  date!: string; // YYYY-MM-DD in DEFAULT_TIMEZONE

  @IsOptional()
  @IsString()
  @Matches(TIME_RE)
  startTime?: string;

  @IsOptional()
  @IsString()
  @Matches(TIME_RE)
  endTime?: string;

  @IsIn(['FULL_DAY_OFF', 'PARTIAL_BLOCK'])
  type!: 'FULL_DAY_OFF' | 'PARTIAL_BLOCK';
}

