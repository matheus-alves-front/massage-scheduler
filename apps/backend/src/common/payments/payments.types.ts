export type PaymentMethod = 'PIX' | 'CARD' | 'APPLE_PAY';
export type PaymentStatus =
  | 'CREATED'
  | 'PENDING'
  | 'PAID'
  | 'FAILED'
  | 'EXPIRED'
  | 'REFUNDED';

export type CreatePaymentInput = {
  bookingId: string;
  amountCents: number;
  currency: string;
  method: PaymentMethod;
};

export type CreatePaymentResult = {
  provider: string;
  providerPaymentId: string;
  status: PaymentStatus;
  clientSecret?: string;
  pixCopyPaste?: string;
  pixQrCodeBase64?: string;
};

export type ParsedWebhookEvent = {
  provider: string;
  eventId: string;
  raw: unknown;
  mappedStatus: PaymentStatus;
  providerPaymentId?: string;
};

export interface PaymentsProvider {
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  parseWebhook(request: { rawBody: Buffer; headers: Record<string, unknown> }): ParsedWebhookEvent;
}

