import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AdminProfessionalsController } from './controllers/admin-professionals.controller';
import { AdminProfessionalAccountsController } from './controllers/admin-professional-accounts.controller';
import { PublicProfessionalsController } from './controllers/public-professionals.controller';
import { ProfessionalsRepository } from './repository/professionals.repository';
import { ProfessionalsService } from './professionals.service';

@Module({
  imports: [AuditModule, NotificationsModule],
  controllers: [PublicProfessionalsController, AdminProfessionalsController, AdminProfessionalAccountsController],
  providers: [ProfessionalsRepository, ProfessionalsService],
  exports: [ProfessionalsService],
})
export class ProfessionalsModule {}
