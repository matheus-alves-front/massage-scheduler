import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { AvailabilityService } from './availability.service';
import { ProfessionalMeAvailabilityController } from './controllers/professional-me-availability.controller';
import { AvailabilityRepository } from './repository/availability.repository';

@Module({
  imports: [AuditModule],
  controllers: [ProfessionalMeAvailabilityController],
  providers: [AvailabilityService, AvailabilityRepository],
  exports: [AvailabilityService],
})
export class AvailabilityModule {}
