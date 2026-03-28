import { apiFetch } from "@/shared/lib/http";

export type AdminService = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  baseDurationMinutes: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export async function listAdminServices(input: {
  page?: number;
  pageSize?: number;
  q?: string;
  isActive?: "true" | "false";
}) {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 50;
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));
  if (input.q) params.set("q", input.q);
  if (input.isActive) params.set("isActive", input.isActive);

  return apiFetch<{ items: AdminService[]; total: number; page: number; pageSize: number }>(
    `/admin/services?${params.toString()}`,
  );
}

export async function getAdminService(id: string) {
  return apiFetch<AdminService>(`/admin/services/${encodeURIComponent(id)}`);
}

export async function createAdminService(input: {
  name: string;
  slug?: string;
  description?: string;
  baseDurationMinutes?: number;
}) {
  return apiFetch<AdminService>(`/admin/services`, {
    method: "POST",
    json: input,
  });
}

export async function updateAdminService(
  id: string,
  input: Partial<{
    name: string;
    slug: string;
    description: string;
    baseDurationMinutes: number;
    isActive: boolean;
  }>,
) {
  return apiFetch<AdminService>(`/admin/services/${encodeURIComponent(id)}`, {
    method: "PATCH",
    json: input,
  });
}

export async function softDeleteAdminService(id: string) {
  return apiFetch<AdminService>(`/admin/services/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

