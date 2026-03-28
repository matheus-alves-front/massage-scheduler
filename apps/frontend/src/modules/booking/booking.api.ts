import { apiFetch } from "@/shared/lib/http";

export async function getBookingSlots(input: {
  professionalSlug: string;
  serviceId: string;
  date: string; // YYYY-MM-DD
  tz: string;
}) {
  const params = new URLSearchParams();
  params.set("professionalSlug", input.professionalSlug);
  params.set("serviceId", input.serviceId);
  params.set("date", input.date);
  params.set("tz", input.tz);
  return apiFetch<{ slots: string[]; timezone: string }>(
    `/public/booking/slots?${params.toString()}`,
  );
}

export type Booking = {
  id: string;
  professionalId: string;
  serviceId: string;
  startAt: string;
  endAt: string;
  status: string;
  priceCents: number;
  currency: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string | null;
  notes: string | null;
  createdAt: string;
};

export async function createBooking(input: {
  professionalSlug: string;
  serviceId: string;
  startAt: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  notes?: string;
}) {
  return apiFetch<Booking>(`/public/bookings`, {
    method: "POST",
    json: input,
  });
}

export async function listClientBookings(token: string) {
  return apiFetch<{ upcoming: any[]; history: any[] }>(`/client/bookings`, {
    headers: { Authorization: `Bearer ${token}` },
    noAuthCookie: true,
  });
}

export async function getClientBooking(token: string, id: string) {
  return apiFetch<any>(`/client/bookings/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
    noAuthCookie: true,
  });
}

export async function cancelClientBooking(token: string, id: string, reason?: string) {
  return apiFetch<any>(`/client/bookings/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    json: { reason },
    noAuthCookie: true,
  });
}

export async function rescheduleClientBooking(token: string, id: string, startAt: string) {
  return apiFetch<any>(`/client/bookings/${encodeURIComponent(id)}/reschedule`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    json: { startAt },
    noAuthCookie: true,
  });
}

