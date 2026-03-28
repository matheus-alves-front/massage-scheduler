"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  getAdminService,
  softDeleteAdminService,
  updateAdminService,
} from "@/modules/services/admin-services.api";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { LoadingState, ErrorState } from "@/shared/components/states";

export default function AdminServiceEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const query = useQuery({
    queryKey: ["adminService", id],
    queryFn: () => getAdminService(id),
  });

  const [draft, setDraft] = useState<any>(null);

  const form = useMemo(() => {
    if (draft) return draft;
    if (!query.data) return null;
    return {
      name: query.data.name ?? "",
      slug: query.data.slug ?? "",
      description: query.data.description ?? "",
      baseDurationMinutes: String(query.data.baseDurationMinutes ?? 60),
      isActive: Boolean(query.data.isActive),
    };
  }, [draft, query.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      updateAdminService(id, {
        name: form.name,
        slug: form.slug,
        description: form.description || undefined,
        baseDurationMinutes: form.baseDurationMinutes ? Number(form.baseDurationMinutes) : undefined,
        isActive: form.isActive,
      }),
    onSuccess: async () => {
      toast.success("Salvo");
      setDraft(null);
      await query.refetch();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Não foi possível salvar"),
  });

  const deleteMutation = useMutation({
    mutationFn: () => softDeleteAdminService(id),
    onSuccess: async () => {
      toast.success("Serviço desativado");
      await query.refetch();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Não foi possível desativar"),
  });

  if (query.isLoading) return <LoadingState title="Carregando..." />;
  if (query.isError) return <ErrorState title="Não foi possível carregar o serviço" />;
  if (!form) return <ErrorState title="Serviço não encontrado" />;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{query.data!.name}</h1>
          <p className="text-sm text-muted-foreground">
            {query.data!.isActive ? "ATIVO" : "INATIVO"} • {query.data!.slug}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Voltar
          </Button>
          {query.data!.isActive ? (
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (!confirm("Desativar serviço?")) return;
                deleteMutation.mutate();
              }}
              disabled={deleteMutation.isPending}
            >
              Desativar
            </Button>
          ) : null}
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Editar</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <Input value={form.name} onChange={(e) => setDraft({ ...(form as any), name: e.target.value })} placeholder="Nome" />
          <Input value={form.slug} onChange={(e) => setDraft({ ...(form as any), slug: e.target.value })} placeholder="Slug" />
          <Input
            className="md:col-span-2"
            value={form.description}
            onChange={(e) => setDraft({ ...(form as any), description: e.target.value })}
            placeholder="Descrição"
          />
          <Input
            value={form.baseDurationMinutes}
            onChange={(e) => setDraft({ ...(form as any), baseDurationMinutes: e.target.value })}
            placeholder="Duração base (min)"
          />
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setDraft({ ...(form as any), isActive: e.target.checked })}
            />
            Ativo
          </label>

          <div className="flex gap-2 md:col-span-2">
            <Button type="button" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
              Salvar
            </Button>
            <Button type="button" variant="outline" onClick={() => setDraft(null)} disabled={saveMutation.isPending}>
              Descartar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

