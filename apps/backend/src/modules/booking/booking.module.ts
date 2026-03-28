import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { BookingRepository } from './repository/booking.repository';
import { BookingService } from './booking.service';
import { ClientBookingController } from './controllers/client-booking.controller';
import { AdminBookingController } from './controllers/admin-booking.controller';
import { ProfessionalBookingController } from './controllers/professional-booking.controller';
import { PublicBookingController } from './controllers/public-booking.controller';

@Module({
  imports: [NotificationsModule, AuditModule],
  controllers: [PublicBookingController, ClientBookingController, ProfessionalBookingController, AdminBookingController],
  providers: [BookingRepository, BookingService],
  exports: [BookingService],
})
export class BookingModule {}
