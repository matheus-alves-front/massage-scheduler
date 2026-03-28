"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  listAdminServices,
  softDeleteAdminService,
} from "@/modules/services/admin-services.api";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { LoadingState, EmptyState, ErrorState } from "@/shared/components/states";

export default function AdminServicesListPage() {
  const [q, setQ] = useState("");
  const [isActive, setIsActive] = useState<"" | "true" | "false">("");

  const query = useQuery({
    queryKey: ["adminServices", { q, isActive }],
    queryFn: () =>
      listAdminServices({
        page: 1,
        pageSize: 100,
        q: q || undefined,
        isActive: isActive || undefined,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => softDeleteAdminService(id),
    onSuccess: async () => {
      toast.success("Serviço desativado");
      await query.refetch();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Não foi possível desativar"),
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Serviços</h1>
          <p className="text-sm text-muted-foreground">Catálogo global (SEO + base para profissionais).</p>
        </div>
        <Button asChild>
          <Link href="/admin/servicos/novo">Novo serviço</Link>
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Busca</label>
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="nome ou slug" />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Status</label>
            <select
              className="h-10 rounded-md border bg-background px-3 text-sm"
              value={isActive}
              onChange={(e) => setIsActive(e.target.value as any)}
            >
              <option value="">Todos</option>
              <option value="true">Ativos</option>
              <option value="false">Inativos</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {query.isLoading ? (
        <LoadingState title="Carregando serviços..." />
      ) : query.isError ? (
        <ErrorState title="Não foi possível carregar serviços" />
      ) : (query.data?.items?.length ?? 0) === 0 ? (
        <EmptyState title="Nenhum serviço encontrado" />
      ) : (
        <div className="grid gap-3">
          {query.data!.items.map((s) => (
            <Card key={s.id}>
              <CardHeader>
                <CardTitle className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                  <span>{s.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {s.isActive ? "ATIVO" : "INATIVO"} • {s.slug}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
                <div className="line-clamp-2">{s.description ?? "—"}</div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline">
                    <Link href={`/admin/servicos/${encodeURIComponent(s.id)}`}>Editar</Link>
                  </Button>
                  {s.isActive ? (
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => {
                        if (!confirm("Desativar serviço? Ele some do catálogo público.")) return;
                        deleteMutation.mutate(s.id);
                      }}
                      disabled={deleteMutation.isPending}
                    >
                      Desativar
                    </Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

