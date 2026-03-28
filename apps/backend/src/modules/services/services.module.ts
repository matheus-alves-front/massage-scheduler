import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { AdminServicesController } from './controllers/admin-services.controller';
import { PublicServicesController } from './controllers/public-services.controller';
import { ServicesRepository } from './repository/services.repository';
import { ServicesService } from './services.service';

@Module({
  imports: [AuditModule],
  controllers: [PublicServicesController, AdminServicesController],
  providers: [ServicesRepository, ServicesService],
  exports: [ServicesService],
})
export class ServicesModule {}
