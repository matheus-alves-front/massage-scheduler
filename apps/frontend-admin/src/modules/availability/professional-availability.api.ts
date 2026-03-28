import { apiFetch } from "@/shared/lib/http";

export type AvailabilityRule = {
  id: string;
  weekday: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
};

export type AvailabilityException = {
  id: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  type: "FULL_DAY_OFF" | "PARTIAL_BLOCK";
};

export type ManualBlock = {
  id: string;
  startAt: string;
  endAt: string;
  reason: string | null;
};

export async function getMyAvailability() {
  return apiFetch<{ rules: AvailabilityRule[]; exceptions: AvailabilityException[]; blocks: ManualBlock[] }>(
    `/professionals/me/availability`,
  );
}

export async function createRule(input: { weekday: number; startTime: string; endTime: string; isActive: boolean }) {
  return apiFetch<AvailabilityRule>(`/professionals/me/availability/rules`, { method: "POST", json: input });
}

export async function updateRule(id: string, input: Partial<{ startTime: string; endTime: string; isActive: boolean }>) {
  return apiFetch<AvailabilityRule>(`/professionals/me/availability/rules/${encodeURIComponent(id)}`, {
    method: "PATCH",
    json: input,
  });
}

export async function deleteRule(id: string) {
  return apiFetch<AvailabilityRule>(`/professionals/me/availability/rules/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function createException(input: { date: string; type: "FULL_DAY_OFF" | "PARTIAL_BLOCK"; startTime?: string; endTime?: string }) {
  return apiFetch<AvailabilityException>(`/professionals/me/availability/exceptions`, { method: "POST", json: input });
}

export async function deleteException(id: string) {
  return apiFetch<AvailabilityException>(`/professionals/me/availability/exceptions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function createBlock(input: { startAt: string; endAt: string; reason?: string }) {
  return apiFetch<ManualBlock>(`/professionals/me/availability/blocks`, { method: "POST", json: input });
}

export async function deleteBlock(id: string) {
  return apiFetch<ManualBlock>(`/professionals/me/availability/blocks/${encodeURIComponent(id)}`, { method: "DELETE" });
}

