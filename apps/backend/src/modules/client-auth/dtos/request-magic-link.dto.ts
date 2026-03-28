import { IsEmail, IsOptional, IsString, ValidateIf } from 'class-validator';

export class RequestMagicLinkDto {
  @ValidateIf((o) => !o.phone)
  @IsOptional()
  @IsEmail()
  email?: string;

  @ValidateIf((o) => !o.email)
  @IsOptional()
  @IsString()
  phone?: string;
}

