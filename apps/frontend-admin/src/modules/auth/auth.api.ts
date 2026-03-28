import { apiFetch } from "@/shared/lib/http";

export type Role = "ADMIN" | "PROFESSIONAL";

export type MeResponse = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: Role;
  createdAt: string;
} | null;

export async function login(input: { email: string; password: string }) {
  return apiFetch<{ accessToken: string }>(`/auth/login`, {
    method: "POST",
    json: input,
  });
}

export async function logout() {
  return apiFetch<{ ok: true }>(`/auth/logout`, { method: "POST" });
}

export async function me() {
  return apiFetch<MeResponse>(`/auth/me`);
}

