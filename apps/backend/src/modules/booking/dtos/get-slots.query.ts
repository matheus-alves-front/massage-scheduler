import { IsOptional, IsString } from 'class-validator';

export class GetSlotsQuery {
  @IsString()
  professionalSlug!: string;

  @IsOptional()
  @IsString()
  professionalServiceId?: string;

  @IsOptional()
  @IsString()
  serviceId?: string;

  @IsString()
  date!: string; // YYYY-MM-DD

  @IsOptional()
  @IsString()
  tz?: string;
}

