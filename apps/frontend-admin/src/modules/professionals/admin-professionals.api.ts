import { apiFetch } from "@/shared/lib/http";

export type AdminProfessional = {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  avatarUrl: string | null;
  tags: string[];
  whatsappPhone: string | null;
  whatsappUrl: string | null;
  instagramUrl: string | null;
  userId: string | null;
  isActive: boolean;
  createdAt: string;
};

export async function listAdminProfessionals(input: {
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
  return apiFetch<{ items: AdminProfessional[]; total: number; page: number; pageSize: number }>(
    `/admin/professionals?${params.toString()}`,
  );
}

export async function getAdminProfessional(id: string) {
  return apiFetch<AdminProfessional>(`/admin/professionals/${encodeURIComponent(id)}`);
}

export async function createAdminProfessional(input: {
  name: string;
  slug?: string;
  bio?: string;
  avatarUrl?: string;
  tags?: string[];
  whatsappPhone?: string;
  whatsappUrl?: string;
  instagramUrl?: string;
  userId?: string;
}) {
  return apiFetch<AdminProfessional>(`/admin/professionals`, {
    method: "POST",
    json: input,
  });
}

export async function updateAdminProfessional(id: string, input: Partial<{
  name: string;
  slug: string;
  bio: string;
  avatarUrl: string;
  tags: string[];
  whatsappPhone: string;
  whatsappUrl: string;
  instagramUrl: string;
  userId: string;
  isActive: boolean;
}>) {
  return apiFetch<AdminProfessional>(`/admin/professionals/${encodeURIComponent(id)}`, {
    method: "PATCH",
    json: input,
  });
}

export async function activateProfessional(id: string) {
  return apiFetch<AdminProfessional>(`/admin/professionals/${encodeURIComponent(id)}/activate`, {
    method: "PATCH",
  });
}

export async function deactivateProfessional(id: string) {
  return apiFetch<AdminProfessional>(`/admin/professionals/${encodeURIComponent(id)}/deactivate`, {
    method: "PATCH",
  });
}

export type CreatedProfessionalAccount = {
  id: string;
  name: string;
  email: string;
  role: "PROFESSIONAL";
  createdAt: string;
};

export async function createProfessionalAccount(
  professionalId: string,
  input: { name?: string; email: string; password: string },
) {
  return apiFetch<CreatedProfessionalAccount>(
    `/admin/professionals/${encodeURIComponent(professionalId)}/account`,
    {
      method: "POST",
      json: input,
    },
  );
}
