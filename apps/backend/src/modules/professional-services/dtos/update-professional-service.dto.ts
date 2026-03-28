import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class UpdateProfessionalServiceDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  priceCents?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  durationMinutes?: number;

  @IsOptional()
  @IsString()
  descriptionOverride?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

