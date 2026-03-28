import { apiFetch } from "@/shared/lib/http";

export type Service = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  baseDurationMinutes: number | null;
};

export async function listServices(input?: { page?: number; pageSize?: number }) {
  const page = input?.page ?? 1;
  const pageSize = input?.pageSize ?? 50;
  return apiFetch<{ items: Service[]; total: number; page: number; pageSize: number }>(
    `/public/services?page=${page}&pageSize=${pageSize}`,
  );
}

export async function getServiceBySlug(slug: string) {
  return apiFetch<Service>(`/public/services/${encodeURIComponent(slug)}`);
}

