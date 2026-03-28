"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  activateProfessional,
  deactivateProfessional,
  listAdminProfessionals,
} from "@/modules/professionals/admin-professionals.api";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { LoadingState, EmptyState, ErrorState } from "@/shared/components/states";

export default function AdminProfessionalsListPage() {
  const [q, setQ] = useState("");
  const [isActive, setIsActive] = useState<"" | "true" | "false">("");

  const query = useQuery({
    queryKey: ["adminProfessionals", { q, isActive }],
    queryFn: () => listAdminProfessionals({ page: 1, pageSize: 100, q: q || undefined, isActive: isActive || undefined }),
  });

  const activateMutation = useMutation({
    mutationFn: (id: string) => activateProfessional(id),
    onSuccess: async () => {
      toast.success("Profissional ativado");
      await query.refetch();
    },
    onError: () => toast.error("Não foi possível ativar"),
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => deactivateProfessional(id),
    onSuccess: async () => {
      toast.success("Profissional inativado");
      await query.refetch();
    },
    onError: () => toast.error("Não foi possível inativar"),
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Profissionais</h1>
          <p className="text-sm text-muted-foreground">Gestão de cadastro, ativação e dados públicos.</p>
        </div>
        <Button asChild>
          <Link href="/admin/profissionais/novo">Novo profissional</Link>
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
        <LoadingState title="Carregando profissionais..." />
      ) : query.isError ? (
        <ErrorState title="Não foi possível carregar profissionais" />
      ) : (query.data?.items?.length ?? 0) === 0 ? (
        <EmptyState title="Nenhum profissional encontrado" />
      ) : (
        <div className="grid gap-3">
          {query.data!.items.map((p) => (
            <Card key={p.id}>
              <CardHeader>
                <CardTitle className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                  <span>{p.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {p.isActive ? "ATIVO" : "INATIVO"} • {p.slug}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
                <div className="line-clamp-2">{p.bio ?? "—"}</div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline">
                    <Link href={`/admin/profissionais/${encodeURIComponent(p.id)}`}>Editar</Link>
                  </Button>
                  {p.isActive ? (
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => {
                        if (!confirm("Inativar profissional? Isso cancela bookings futuros e envia email.")) return;
                        deactivateMutation.mutate(p.id);
                      }}
                      disabled={deactivateMutation.isPending}
                    >
                      Inativar
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={() => activateMutation.mutate(p.id)}
                      disabled={activateMutation.isPending}
                    >
                      Ativar
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

