import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { BookingService } from '../booking.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/bookings')
export class AdminBookingController {
  constructor(private readonly booking: BookingService) {}

  @Get()
  list(
    @Query('professionalId') professionalId?: string,
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.booking.listAdminBookings({ professionalId, status, from, to });
  }

  @Patch(':id/status')
  setStatus(@Param('id') id: string, @Body('status') status?: string, @Body('reason') reason?: string) {
    return this.booking.setAdminBookingStatus(id, status, reason);
  }
}

