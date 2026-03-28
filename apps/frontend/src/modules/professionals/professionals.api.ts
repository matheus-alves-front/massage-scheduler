import { apiFetch } from "@/shared/lib/http";

export type ProfessionalServiceItem = {
  id: string;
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

export type Professional = {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  avatarUrl: string | null;
  tags: string[];
  whatsappPhone: string | null;
  whatsappUrl: string | null;
  instagramUrl: string | null;
};

export type ProfessionalPublicDetails = Professional & {
  services: ProfessionalServiceItem[];
  ratingSummary: { average: number; count: number };
};

export async function listProfessionals(input?: {
  page?: number;
  pageSize?: number;
  serviceId?: string;
  tag?: string;
}) {
  const page = input?.page ?? 1;
  const pageSize = input?.pageSize ?? 20;
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));
  if (input?.serviceId) params.set("serviceId", input.serviceId);
  if (input?.tag) params.set("tag", input.tag);

  return apiFetch<{ items: Professional[]; total: number; page: number; pageSize: number }>(
    `/public/professionals?${params.toString()}`,
  );
}

export async function getProfessionalBySlug(slug: string) {
  return apiFetch<ProfessionalPublicDetails>(`/public/professionals/${encodeURIComponent(slug)}`);
}

export async function listProfessionalServices(slug: string) {
  return apiFetch<ProfessionalServiceItem[]>(
    `/public/professionals/${encodeURIComponent(slug)}/services`,
  );
}

