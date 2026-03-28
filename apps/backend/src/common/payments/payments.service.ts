import { Inject, Injectable } from '@nestjs/common';
import type { CreatePaymentInput, PaymentsProvider } from './payments.types';

export const PAYMENTS_PROVIDER = Symbol('PAYMENTS_PROVIDER');

@Injectable()
export class PaymentsService {
  constructor(
    @Inject(PAYMENTS_PROVIDER) private readonly provider: PaymentsProvider,
  ) {}

  createPayment(input: CreatePaymentInput) {
    return this.provider.createPayment(input);
  }

  parseWebhook(request: { rawBody: Buffer; headers: Record<string, unknown> }) {
    return this.provider.parseWebhook(request);
  }
}

