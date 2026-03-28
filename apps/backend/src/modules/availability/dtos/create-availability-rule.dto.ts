import { IsBoolean, IsInt, IsOptional, IsString, Max, Min, Matches } from 'class-validator';

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export class CreateAvailabilityRuleDto {
  @IsInt()
  @Min(0)
  @Max(6)
  weekday!: number;

  @IsString()
  @Matches(TIME_RE)
  startTime!: string;

  @IsString()
  @Matches(TIME_RE)
  endTime!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

