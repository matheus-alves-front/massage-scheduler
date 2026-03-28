import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ClientJwtAuthGuard } from '../../../common/auth/client-jwt-auth.guard';
import type { ClientJwtPayload } from '../../../common/auth/client-jwt.strategy';
import { CancelBookingDto } from '../dtos/cancel-booking.dto';
import { RescheduleBookingDto } from '../dtos/reschedule-booking.dto';
import { BookingService } from '../booking.service';

type ClientRequest = Request & { user?: ClientJwtPayload };

@UseGuards(ClientJwtAuthGuard)
@Controller('client/bookings')
export class ClientBookingController {
  constructor(private readonly booking: BookingService) {}

  @Get()
  list(@Req() req: ClientRequest) {
    return this.booking.listClientBookings({ email: req.user?.email, phone: req.user?.phone });
  }

  @Get(':id')
  get(@Req() req: ClientRequest, @Param('id') id: string) {
    return this.booking.getClientBooking({ email: req.user?.email, phone: req.user?.phone }, id);
  }

  @Post(':id/cancel')
  cancel(@Req() req: ClientRequest, @Param('id') id: string, @Body() dto: CancelBookingDto) {
    return this.booking.cancelClientBooking({ email: req.user?.email, phone: req.user?.phone }, id, dto.reason);
  }

  @Post(':id/reschedule')
  reschedule(@Req() req: ClientRequest, @Param('id') id: string, @Body() dto: RescheduleBookingDto) {
    return this.booking.rescheduleClientBooking({ email: req.user?.email, phone: req.user?.phone }, id, dto.startAt);
  }
}

