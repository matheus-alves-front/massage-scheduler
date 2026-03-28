import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import QRCode from 'qrcode';
import type {
  CreatePaymentInput,
  CreatePaymentResult,
  ParsedWebhookEvent,
  PaymentsProvider,
} from '../payments.types';

@Injectable()
export class MockPaymentsProvider implements PaymentsProvider {
  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const providerPaymentId = `mock_${randomUUID()}`;

    if (input.method === 'PIX') {
      const pixCopyPaste = `00020126MOCK${providerPaymentId}5204000053039865406${input.amountCents}5802BR5909MOCKPAY6009SAO_PAULO`;
      const dataUrl = await QRCode.toDataURL(pixCopyPaste, { margin: 1, width: 320 });
      const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');

      return {
        provider: 'mock',
        providerPaymentId,
        status: 'PENDING',
        pixCopyPaste,
        pixQrCodeBase64: base64,
      };
    }

    return {
      provider: 'mock',
      providerPaymentId,
      status: 'PENDING',
      clientSecret: `mock_secret_${randomUUID()}`,
    };
  }

  parseWebhook(request: { rawBody: Buffer; headers: Record<string, unknown> }): ParsedWebhookEvent {
    const rawText = request.rawBody.toString('utf8');
    const data = safeJsonParse(rawText) as
      | { eventId?: string; providerPaymentId?: string; status?: string }
      | undefined;

    const mappedStatus =
      data?.status === 'FAILED'
        ? 'FAILED'
        : data?.status === 'EXPIRED'
          ? 'EXPIRED'
          : data?.status === 'PENDING'
            ? 'PENDING'
            : 'PAID';

    return {
      provider: 'mock',
      eventId: data?.eventId ?? `mock_event_${randomUUID()}`,
      raw: data ?? rawText,
      mappedStatus,
      providerPaymentId: data?.providerPaymentId,
    };
  }
}

function safeJsonParse(input: string): unknown {
  try {
    return JSON.parse(input);
  } catch {
    return undefined;
  }
}
