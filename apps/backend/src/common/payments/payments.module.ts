import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../configs/env.schema';
import { PaymentsService, PAYMENTS_PROVIDER } from './payments.service';
import { MockPaymentsProvider } from './providers/mock-payments.provider';
import { StripePaymentsProvider } from './providers/stripe-payments.provider';

@Global()
@Module({
  providers: [
    PaymentsService,
    MockPaymentsProvider,
    StripePaymentsProvider,
    {
      provide: PAYMENTS_PROVIDER,
      inject: [ConfigService, MockPaymentsProvider, StripePaymentsProvider],
      useFactory: (
        config: ConfigService<Env, true>,
        mock: MockPaymentsProvider,
        stripe: StripePaymentsProvider,
      ) => {
        const provider = config.get('PAYMENTS_PROVIDER');
        return provider === 'stripe' ? stripe : mock;
      },
    },
  ],
  exports: [PaymentsService, MockPaymentsProvider, StripePaymentsProvider],
})
export class PaymentsModule {}
