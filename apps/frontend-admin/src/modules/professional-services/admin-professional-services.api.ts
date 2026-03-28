import { apiFetch } from "@/shared/lib/http";

export type AdminProfessionalService = {
  id: string;
  professionalId: string;
  serviceId: string;
  isActive: boolean;
  priceCents: number;
  durationMinutes: number | null;
  descriptionOverride: string | null;
  service: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    baseDurationMinutes: number | null;
  };
};

export async function listAdminProfessionalServices(professionalId: string) {
  return apiFetch<AdminProfessionalService[]>(
    `/admin/professionals/${encodeURIComponent(professionalId)}/services`,
  );
}

export async function createAdminProfessionalService(
  professionalId: string,
  input: {
    serviceId: string;
    priceCents: number;
    durationMinutes?: number;
    descriptionOverride?: string;
  },
) {
  return apiFetch<AdminProfessionalService>(
    `/admin/professionals/${encodeURIComponent(professionalId)}/services`,
    {
      method: "POST",
      json: input,
    },
  );
}

export async function updateAdminProfessionalService(
  professionalId: string,
  id: string,
  input: Partial<{
    priceCents: number;
    durationMinutes: number;
    descriptionOverride: string | null;
    isActive: boolean;
  }>,
) {
  return apiFetch<AdminProfessionalService>(
    `/admin/professionals/${encodeURIComponent(professionalId)}/services/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      json: input,
    },
  );
}

