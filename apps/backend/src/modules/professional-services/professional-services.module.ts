import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { AdminProfessionalServicesController } from './controllers/admin-professional-services.controller';
import { PublicProfessionalServicesController } from './controllers/public-professional-services.controller';
import { ProfessionalMeServicesController } from './controllers/professional-me-services.controller';
import { ProfessionalServicesRepository } from './repository/professional-services.repository';
import { ProfessionalServicesService } from './professional-services.service';

@Module({
  imports: [AuditModule],
  controllers: [PublicProfessionalServicesController, ProfessionalMeServicesController, AdminProfessionalServicesController],
  providers: [ProfessionalServicesRepository, ProfessionalServicesService],
  exports: [ProfessionalServicesService],
})
export class ProfessionalServicesModule {}
