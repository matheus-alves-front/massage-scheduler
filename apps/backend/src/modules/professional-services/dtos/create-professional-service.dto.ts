import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateProfessionalServiceDto {
  @IsString()
  serviceId!: string;

  @IsInt()
  @Min(1)
  priceCents!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  durationMinutes?: number;

  @IsOptional()
  @IsString()
  descriptionOverride?: string;
}

