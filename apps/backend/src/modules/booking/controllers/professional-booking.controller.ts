import { Body, Controller, Get, Patch, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { BookingService } from '../booking.service';
import { CancelBookingDto } from '../dtos/cancel-booking.dto';

type AuthedRequest = Request & { user?: { sub?: string } };

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('PROFESSIONAL')
@Controller('professionals/me/bookings')
export class ProfessionalBookingController {
  constructor(private readonly booking: BookingService) {}

  @Get()
  list(@Req() req: AuthedRequest, @Query('startAt') startAt: string, @Query('endAt') endAt: string) {
    return this.booking.listProfessionalBookings(req.user?.sub as string, { startAt, endAt });
  }

  @Patch(':id/status')
  setStatus(@Req() req: AuthedRequest, @Param('id') id: string, @Body('status') status: 'COMPLETED' | 'NO_SHOW') {
    return this.booking.setProfessionalBookingStatus(req.user?.sub as string, id, status);
  }

  @Post(':id/cancel')
  cancel(@Req() req: AuthedRequest, @Param('id') id: string, @Body() dto: CancelBookingDto) {
    return this.booking.cancelProfessionalBooking(req.user?.sub as string, id, dto.reason);
  }
}
