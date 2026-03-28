import { apiFetch } from "@/shared/lib/http";

export type ProfessionalBooking = {
  id: string;
  startAt: string;
  endAt: string;
  status: "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELED" | "NO_SHOW";
  priceCents: number;
  currency: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string | null;
  service: { id: string; name: string; slug: string };
  payments: Array<{ id: string; status: string; method: string }>;
};

export async function listMyBookings(input: { startAt: string; endAt: string }) {
  const params = new URLSearchParams();
  params.set("startAt", input.startAt);
  params.set("endAt", input.endAt);
  return apiFetch<ProfessionalBooking[]>(`/professionals/me/bookings?${params.toString()}`);
}

export async function setMyBookingStatus(input: { id: string; status: "COMPLETED" | "NO_SHOW" }) {
  return apiFetch(`/professionals/me/bookings/${encodeURIComponent(input.id)}/status`, {
    method: "PATCH",
    json: { status: input.status },
  });
}

export async function cancelMyBooking(input: { id: string; reason?: string }) {
  return apiFetch(`/professionals/me/bookings/${encodeURIComponent(input.id)}/cancel`, {
    method: "POST",
    json: { reason: input.reason },
  });
}
