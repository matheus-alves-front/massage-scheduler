import { apiFetch } from "@/shared/lib/http";

export type Payment = {
  id: string;
  bookingId: string;
  provider: string;
  providerPaymentId: string;
  method: "PIX" | "CARD" | "APPLE_PAY";
  status: string;
  amountCents: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
};

export type ProviderPayload = {
  provider: string;
  providerPaymentId: string;
  status: string;
  clientSecret?: string;
  pixCopyPaste?: string;
  pixQrCodeBase64?: string;
};

export async function getPaymentMethods() {
  return apiFetch<{ provider: string; methods: Array<Payment["method"]> }>(
    `/public/payments/methods`,
  );
}

export async function createPayment(input: { bookingId: string; method: Payment["method"] }) {
  return apiFetch<{ payment: Payment; providerPayload: ProviderPayload }>(
    `/public/payments/create`,
    { method: "POST", json: input },
  );
}

export async function getPaymentStatus(bookingId: string) {
  return apiFetch<Payment>(`/public/payments/${encodeURIComponent(bookingId)}`);
}
