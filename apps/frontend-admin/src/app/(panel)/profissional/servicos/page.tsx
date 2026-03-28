"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useSession } from "@/modules/auth/use-session";
import { listServices } from "@/modules/services/services.api";
import {
  createMyProfessionalService,
  listMyProfessionalServices,
  updateMyProfessionalService,
} from "@/modules/professional-services/professional-services.api";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Modal } from "@/shared/components/ui/modal";
import { LoadingState, ErrorState, EmptyState } from "@/shared/components/states";
import { formatCurrencyBRL } from "@/shared/lib/format";

export default function ProfessionalServicesPage() {
  const session = useSession();
  const servicesQuery = useQuery({ queryKey: ["services", "public"], queryFn: () => listServices({ page: 1, pageSize: 200 }) });
  const myQuery = useQuery({ queryKey: ["myServices"], queryFn: listMyProfessionalServices, enabled: session.data?.role === "PROFESSIONAL" });

  const [modalOpen, setModalOpen] = useState(false);
  const [createDraft, setCreateDraft] = useState({ serviceId: "", priceCents: 0, durationMinutes: 60, descriptionOverride: "" });

  const myByServiceId = useMemo(() => {
    const map = new Map<string, any>();
    (myQuery.data ?? []).forEach((s) => map.set(s.serviceId, s));
    return map;
  }, [myQuery.data]);

  const createMutation = useMutation({
    mutationFn: () =>
      createMyProfessionalService({
        serviceId: createDraft.serviceId,
        priceCents: createDraft.priceCents,
        durationMinutes: createDraft.durationMinutes,
        descriptionOverride: createDraft.descriptionOverride || undefined,
      }),
    onSuccess: async () => {
      toast.success("Serviço ativado");
      setModalOpen(false);
      await myQuery.refetch();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro"),
  });

  const updateMutation = useMutation({
    mutationFn: (input: { id: string; patch: any }) => updateMyProfessionalService(input.id, input.patch),
    onSuccess: async () => {
      toast.success("Atualizado");
      await myQuery.refetch();
    },
    onError: () => toast.error("Erro ao atualizar"),
  });

  if (session.isLoading) return <LoadingState title="Carregando..." />;
  if (!session.data) return <ErrorState title="Não autenticado" />;
  if (session.data.role !== "PROFESSIONAL") return <ErrorState title="Acesso restrito" description="Apenas PROFESSIONAL." />;

  if (servicesQuery.isLoading || myQuery.isLoading) return <LoadingState title="Carregando serviços..." />;
  if (servicesQuery.isError || myQuery.isError) return <ErrorState title="Não foi possível carregar" />;

  const all = servicesQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Serviços</h1>
          <p className="text-sm text-muted-foreground">Ative serviços do catálogo global e configure preço/duração.</p>
        </div>
        <Button type="button" onClick={() => setModalOpen(true)}>
          Ativar novo
        </Button>
      </header>

      {!all.length ? (
        <EmptyState title="Sem serviços no catálogo" />
      ) : (
        <div className="grid gap-3">
          {all.map((s) => {
            const mine = myByServiceId.get(s.id) as any | undefined;
            return (
              <Card key={s.id}>
                <CardHeader>
                  <CardTitle className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                    <span>{s.name}</span>
                    <span className="text-sm text-muted-foreground">{mine ? (mine.isActive ? "ATIVO" : "INATIVO") : "NÃO CONFIGURADO"}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-muted-foreground">
                  <div>{s.description ?? "—"}</div>
                  {mine ? (
                    <div className="grid gap-2 md:grid-cols-4">
                      <Input
                        defaultValue={String(mine.priceCents)}
                        onBlur={(e) => updateMutation.mutate({ id: mine.id, patch: { priceCents: Number(e.target.value) } })}
                        placeholder="priceCents"
                      />
                      <Input
                        defaultValue={String(mine.durationMinutes ?? s.baseDurationMinutes ?? 60)}
                        onBlur={(e) => updateMutation.mutate({ id: mine.id, patch: { durationMinutes: Number(e.target.value) } })}
                        placeholder="durationMinutes"
                      />
                      <Input
                        defaultValue={mine.descriptionOverride ?? ""}
                        onBlur={(e) => updateMutation.mutate({ id: mine.id, patch: { descriptionOverride: e.target.value || null } })}
                        placeholder="descrição"
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant={mine.isActive ? "destructive" : "default"}
                          onClick={() => {
                            if (mine.isActive && !confirm("Desativar serviço?")) return;
                            updateMutation.mutate({ id: mine.id, patch: { isActive: !mine.isActive } });
                          }}
                          disabled={updateMutation.isPending}
                        >
                          {mine.isActive ? "Desativar" : "Ativar"}
                        </Button>
                        <div className="text-xs text-muted-foreground self-center">
                          {formatCurrencyBRL(mine.priceCents)}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      onClick={() => {
                        setCreateDraft({ serviceId: s.id, priceCents: 15000, durationMinutes: s.baseDurationMinutes ?? 60, descriptionOverride: "" });
                        setModalOpen(true);
                      }}
                    >
                      Configurar
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        title="Ativar serviço"
        onClose={() => setModalOpen(false)}
        footer={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={() => createMutation.mutate()} disabled={createMutation.isPending || !createDraft.serviceId}>
              Salvar
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Serviço</label>
            <select
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              value={createDraft.serviceId}
              onChange={(e) => setCreateDraft((d) => ({ ...d, serviceId: e.target.value }))}
            >
              <option value="">Selecione...</option>
              {all.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <Input
            placeholder="priceCents"
            value={String(createDraft.priceCents)}
            onChange={(e) => setCreateDraft((d) => ({ ...d, priceCents: Number(e.target.value) }))}
          />
          <Input
            placeholder="durationMinutes"
            value={String(createDraft.durationMinutes)}
            onChange={(e) => setCreateDraft((d) => ({ ...d, durationMinutes: Number(e.target.value) }))}
          />
          <Input
            placeholder="descriptionOverride (opcional)"
            value={createDraft.descriptionOverride}
            onChange={(e) => setCreateDraft((d) => ({ ...d, descriptionOverride: e.target.value }))}
          />
        </div>
      </Modal>
    </div>
  );
}

