import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PublicPaymentsController } from './controllers/public-payments.controller';
import { WebhooksPaymentsController } from './controllers/webhooks-payments.controller';
import { PaymentsAppService } from './payments.service';

@Module({
  imports: [NotificationsModule, AuditModule],
  controllers: [PublicPaymentsController, WebhooksPaymentsController],
  providers: [PaymentsAppService],
  exports: [PaymentsAppService],
})
export class PaymentsAppModule {}

