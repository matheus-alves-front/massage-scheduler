import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import type { Env } from '../../configs/env.schema';
import type {
  CreatePaymentInput,
  CreatePaymentResult,
  ParsedWebhookEvent,
  PaymentsProvider,
} from '../payments.types';

@Injectable()
export class StripePaymentsProvider implements PaymentsProvider {
  private readonly stripe?: Stripe;

  constructor(private readonly config: ConfigService<Env, true>) {
    const secretKey = config.get('STRIPE_SECRET_KEY');
    if (secretKey) {
      this.stripe = new Stripe(secretKey, { apiVersion: '2025-08-27.basil' });
    }
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    if (!this.stripe) {
      throw new Error('StripePaymentsProvider not configured: missing STRIPE_SECRET_KEY');
    }

    // NOTE: Stripe specifics (PIX/CARD/ApplePay) depend on account capabilities and region.
    // We'll refine the payment intent/session strategy when wiring the actual checkout UI.
    const intent = await this.stripe.paymentIntents.create({
      amount: input.amountCents,
      currency: input.currency.toLowerCase(),
      metadata: { bookingId: input.bookingId },
      payment_method_types: input.method === 'PIX' ? ['pix'] : ['card'],
    });

    return {
      provider: 'stripe',
      providerPaymentId: intent.id,
      status: 'PENDING',
      clientSecret: intent.client_secret ?? undefined,
    };
  }

  parseWebhook(request: { rawBody: Buffer; headers: Record<string, unknown> }): ParsedWebhookEvent {
    if (!this.stripe) {
      throw new Error('StripePaymentsProvider not configured: missing STRIPE_SECRET_KEY');
    }

    const webhookSecret = this.config.get('STRIPE_WEBHOOK_SECRET');
    if (!webhookSecret) {
      throw new Error('StripePaymentsProvider not configured: missing STRIPE_WEBHOOK_SECRET');
    }

    const signature = request.headers['stripe-signature'];
    if (typeof signature !== 'string') {
      throw new Error('Missing stripe-signature header');
    }

    const event = this.stripe.webhooks.constructEvent(request.rawBody, signature, webhookSecret);

    const object = (event.data as { object?: unknown }).object as
      | Stripe.PaymentIntent
      | undefined;

    const providerPaymentId = object?.id;
    const mappedStatus = mapStripeStatusToPaymentStatus(object?.status);

    return {
      provider: 'stripe',
      eventId: event.id,
      raw: event,
      mappedStatus,
      providerPaymentId,
    };
  }
}

function mapStripeStatusToPaymentStatus(
  status: Stripe.PaymentIntent.Status | undefined,
): ParsedWebhookEvent['mappedStatus'] {
  switch (status) {
    case 'succeeded':
      return 'PAID';
    case 'processing':
      return 'PENDING';
    case 'canceled':
      return 'FAILED';
    case 'requires_payment_method':
    case 'requires_confirmation':
    case 'requires_action':
    case 'requires_capture':
      return 'PENDING';
    default:
      return 'PENDING';
  }
}
