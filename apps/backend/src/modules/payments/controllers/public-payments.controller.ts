import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CreatePaymentDto } from '../dtos/create-payment.dto';
import { PaymentsAppService } from '../payments.service';

@Controller()
export class PublicPaymentsController {
  constructor(private readonly payments: PaymentsAppService) {}

  @Get('public/payments/methods')
  methods() {
    return this.payments.getAvailableMethods();
  }

  @Post('public/payments/create')
  create(@Body() dto: CreatePaymentDto) {
    return this.payments.createPayment(dto);
  }

  @Get('public/payments/:bookingId')
  get(@Param('bookingId') bookingId: string) {
    return this.payments.getPaymentStatus(bookingId);
  }
}
