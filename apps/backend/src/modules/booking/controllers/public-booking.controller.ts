import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { CreateBookingDto } from '../dtos/create-booking.dto';
import { GetSlotsQuery } from '../dtos/get-slots.query';
import { BookingService } from '../booking.service';

@Controller()
export class PublicBookingController {
  constructor(private readonly booking: BookingService) {}

  @Get('public/booking/slots')
  slots(@Query() query: GetSlotsQuery) {
    return this.booking.getSlots({
      professionalSlug: query.professionalSlug,
      professionalServiceId: query.professionalServiceId,
      serviceId: query.serviceId,
      date: query.date,
      tz: query.tz,
    });
  }

  @Post('public/bookings')
  create(@Body() dto: CreateBookingDto) {
    return this.booking.createPublicBooking(dto);
  }
}
