"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { listAudit } from "@/modules/audit/audit.api";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { LoadingState, EmptyState, ErrorState } from "@/shared/components/states";
import { formatDateTimeBR } from "@/shared/lib/format";

export default function AdminAuditPage() {
  const [filters, setFilters] = useState({
    action: "",
    entityType: "",
    entityId: "",
  });

  const query = useQuery({
    queryKey: ["audit", filters],
    queryFn: () =>
      listAudit({
        page: 1,
        pageSize: 100,
        action: filters.action || undefined,
        entityType: filters.entityType || undefined,
        entityId: filters.entityId || undefined,
      }),
  });

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Auditoria</h1>
        <p className="text-sm text-muted-foreground">Eventos críticos do MVP.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-4">
          <Input
            placeholder="action"
            value={filters.action}
            onChange={(e) => setFilters((f) => ({ ...f, action: e.target.value }))}
          />
          <Input
            placeholder="entityType"
            value={filters.entityType}
            onChange={(e) => setFilters((f) => ({ ...f, entityType: e.target.value }))}
          />
          <Input
            placeholder="entityId"
            value={filters.entityId}
            onChange={(e) => setFilters((f) => ({ ...f, entityId: e.target.value }))}
          />
          <Button type="button" variant="outline" onClick={() => query.refetch()}>
            Atualizar
          </Button>
        </CardContent>
      </Card>

      {query.isLoading ? (
        <LoadingState title="Carregando auditoria..." />
      ) : query.isError ? (
        <ErrorState title="Não foi possível carregar auditoria" />
      ) : (query.data?.items?.length ?? 0) === 0 ? (
        <EmptyState title="Sem eventos" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Eventos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {query.data!.items.map((e) => (
              <div key={e.id} className="rounded-lg border bg-background p-3 text-sm">
                <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                  <div className="font-medium">{e.action}</div>
                  <div className="text-xs text-muted-foreground">{formatDateTimeBR(e.createdAt)}</div>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {e.entityType} • {e.entityId} • {e.actorRole ?? "—"}
                </div>
                <pre className="mt-2 overflow-x-auto rounded-md border bg-card p-2 text-xs text-muted-foreground">
                  {JSON.stringify(e.payloadJson ?? {}, null, 2)}
                </pre>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

