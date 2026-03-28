import { apiFetch } from "@/shared/lib/http";

export type MyProfessionalService = {
  id: string;
  professionalId: string;
  serviceId: string;
  isActive: boolean;
  priceCents: number;
  durationMinutes: number | null;
  descriptionOverride: string | null;
  service: { id: string; name: string; slug: string; description: string | null; baseDurationMinutes: number | null };
};

export async function listMyProfessionalServices() {
  return apiFetch<MyProfessionalService[]>(`/professionals/me/services`);
}

export async function createMyProfessionalService(input: {
  serviceId: string;
  priceCents: number;
  durationMinutes?: number;
  descriptionOverride?: string;
}) {
  return apiFetch<MyProfessionalService>(`/professionals/me/services`, {
    method: "POST",
    json: input,
  });
}

export async function updateMyProfessionalService(id: string, input: Partial<{
  priceCents: number;
  durationMinutes: number;
  descriptionOverride: string;
  isActive: boolean;
}>) {
  return apiFetch<MyProfessionalService>(`/professionals/me/services/${encodeURIComponent(id)}`, {
    method: "PATCH",
    json: input,
  });
}

