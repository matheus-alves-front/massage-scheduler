import { MiddlewareConsumer, Module, type NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppConfigModule } from './common/configs/app-config.module';
import { CommonAuthModule } from './common/auth/common-auth.module';
import { MailModule } from './common/mail/mail.module';
import { ObservabilityModule } from './common/observability/observability.module';
import { CorrelationIdMiddleware } from './common/observability/correlation-id.middleware';
import { PaymentsModule } from './common/payments/payments.module';
import { PrismaModule } from './common/prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { AvailabilityModule } from './modules/availability/availability.module';
import { AuditModule } from './modules/audit/audit.module';
import { BookingModule } from './modules/booking/booking.module';
import { ClientAuthModule } from './modules/client-auth/client-auth.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PaymentsAppModule } from './modules/payments/payments.module';
import { ProfessionalServicesModule } from './modules/professional-services/professional-services.module';
import { ProfessionalsModule } from './modules/professionals/professionals.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { ServicesModule } from './modules/services/services.module';
import { PoliciesModule } from './modules/policies/policies.module';
import { BootstrapModule } from './modules/bootstrap/bootstrap.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigService } from '@nestjs/config';
import type { Env } from './common/configs/env.schema';

@Module({
  imports: [
    AppConfigModule,
    ObservabilityModule,
    PrismaModule,
    MailModule,
    PaymentsModule,
    CommonAuthModule,
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => [
        {
          ttl: config.get('RATE_LIMIT_TTL_SECONDS'),
          limit: config.get('RATE_LIMIT_LIMIT'),
        },
      ],
    }),
    AuthModule,
    ServicesModule,
    ProfessionalsModule,
    ProfessionalServicesModule,
    AvailabilityModule,
    BookingModule,
    ClientAuthModule,
    NotificationsModule,
    AuditModule,
    PaymentsAppModule,
    ReviewsModule,
    PoliciesModule,
    BootstrapModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CorrelationIdMiddleware).forRoutes('*');
  }
}
