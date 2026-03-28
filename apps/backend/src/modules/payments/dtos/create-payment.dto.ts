import { IsIn, IsString } from 'class-validator';

export class CreatePaymentDto {
  @IsString()
  bookingId!: string;

  @IsIn(['PIX', 'CARD', 'APPLE_PAY'])
  method!: 'PIX' | 'CARD' | 'APPLE_PAY';
}

