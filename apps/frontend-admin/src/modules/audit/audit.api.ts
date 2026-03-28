import { apiFetch } from "@/shared/lib/http";

export type AuditLog = {
  id: string;
  actorUserId: string | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string;
  payloadJson: unknown;
  createdAt: string;
};

export async function listAudit(input: {
  page?: number;
  pageSize?: number;
  actorUserId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  from?: string;
  to?: string;
}) {
  const params = new URLSearchParams();
  params.set("page", String(input.page ?? 1));
  params.set("pageSize", String(input.pageSize ?? 50));
  if (input.actorUserId) params.set("actorUserId", input.actorUserId);
  if (input.action) params.set("action", input.action);
  if (input.entityType) params.set("entityType", input.entityType);
  if (input.entityId) params.set("entityId", input.entityId);
  if (input.from) params.set("from", input.from);
  if (input.to) params.set("to", input.to);

  return apiFetch<{ items: AuditLog[]; total: number; page: number; pageSize: number }>(
    `/admin/audit?${params.toString()}`,
  );
}

