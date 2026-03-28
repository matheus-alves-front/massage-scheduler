"use client";

import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  activateProfessional,
  createProfessionalAccount,
  deactivateProfessional,
  getAdminProfessional,
  updateAdminProfessional,
} from "@/modules/professionals/admin-professionals.api";
import { listAdminServices } from "@/modules/services/admin-services.api";
import {
  createAdminProfessionalService,
  listAdminProfessionalServices,
  updateAdminProfessionalService,
} from "@/modules/professional-services/admin-professional-services.api";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { LoadingState, ErrorState } from "@/shared/components/states";
import { formatCurrencyBRL } from "@/shared/lib/format";

export default function AdminProfessionalEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const query = useQuery({
    queryKey: ["adminProfessional", id],
    queryFn: () => getAdminProfessional(id),
  });

  const [draft, setDraft] = useState<any>(null);
  const [serviceDraft, setServiceDraft] = useState({
    serviceId: "",
    priceCents: 15000,
    durationMinutes: 60,
    descriptionOverride: "",
  });
  const [accountDraft, setAccountDraft] = useState({ email: "", password: "", name: "" });

  const servicesQuery = useQuery({
    queryKey: ["adminServices", "all"],
    queryFn: () => listAdminServices({ page: 1, pageSize: 200 }),
  });

  const professionalServicesQuery = useQuery({
    queryKey: ["adminProfessionalServices", id],
    queryFn: () => listAdminProfessionalServices(id),
  });

  const form = useMemo(() => {
    if (draft) return draft;
    if (!query.data) return null;
    return {
      name: query.data.name ?? "",
      slug: query.data.slug ?? "",
      bio: query.data.bio ?? "",
      avatarUrl: query.data.avatarUrl ?? "",
      tags: (query.data.tags ?? []).join(", "),
      whatsappPhone: query.data.whatsappPhone ?? "",
      whatsappUrl: query.data.whatsappUrl ?? "",
      instagramUrl: query.data.instagramUrl ?? "",
      userId: query.data.userId ?? "",
    };
  }, [draft, query.data]);

  const existingByServiceId = useMemo(() => {
    const map = new Map<string, any>();
    (professionalServicesQuery.data ?? []).forEach((s: any) => map.set(s.serviceId, s));
    return map;
  }, [professionalServicesQuery.data]);

  const availableToAdd = useMemo(() => {
    const all = servicesQuery.data?.items ?? [];
    return all.filter((s) => s.isActive && !existingByServiceId.has(s.id));
  }, [existingByServiceId, servicesQuery.data?.items]);

  const saveMutation = useMutation({
    mutationFn: () =>
      updateAdminProfessional(id, {
        name: form.name,
        slug: form.slug,
        bio: form.bio || undefined,
        avatarUrl: form.avatarUrl || undefined,
        tags: form.tags ? form.tags.split(",").map((s: string) => s.trim()).filter(Boolean) : [],
        whatsappPhone: form.whatsappPhone || undefined,
        whatsappUrl: form.whatsappUrl || undefined,
        instagramUrl: form.instagramUrl || undefined,
        userId: form.userId || undefined,
      }),
    onSuccess: async () => {
      toast.success("Salvo");
      setDraft(null);
      await query.refetch();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Não foi possível salvar"),
  });

  const createServiceMutation = useMutation({
    mutationFn: () =>
      createAdminProfessionalService(id, {
        serviceId: serviceDraft.serviceId,
        priceCents: Number(serviceDraft.priceCents),
        durationMinutes: Number(serviceDraft.durationMinutes),
        descriptionOverride: serviceDraft.descriptionOverride || undefined,
      }),
    onSuccess: async () => {
      toast.success("Serviço adicionado");
      setServiceDraft((d) => ({ ...d, serviceId: "" }));
      await professionalServicesQuery.refetch();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Não foi possível adicionar"),
  });

  const updateServiceMutation = useMutation({
    mutationFn: (input: { id: string; patch: any }) =>
      updateAdminProfessionalService(id, input.id, input.patch),
    onSuccess: async () => {
      toast.success("Atualizado");
      await professionalServicesQuery.refetch();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Não foi possível atualizar"),
  });

  const createAccountMutation = useMutation({
    mutationFn: () =>
      createProfessionalAccount(id, {
        name: accountDraft.name || undefined,
        email: accountDraft.email,
        password: accountDraft.password,
      }),
    onSuccess: async () => {
      toast.success("Conta do profissional criada");
      setAccountDraft({ email: "", password: "", name: "" });
      await query.refetch();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Não foi possível criar a conta"),
  });

  const activateMutation = useMutation({
    mutationFn: () => activateProfessional(id),
    onSuccess: async () => {
      toast.success("Ativado");
      await query.refetch();
    },
    onError: () => toast.error("Não foi possível ativar"),
  });

  const deactivateMutation = useMutation({
    mutationFn: () => deactivateProfessional(id),
    onSuccess: async () => {
      toast.success("Inativado");
      await query.refetch();
    },
    onError: () => toast.error("Não foi possível inativar"),
  });

  if (query.isLoading || servicesQuery.isLoading || professionalServicesQuery.isLoading) {
    return <LoadingState title="Carregando..." />;
  }
  if (query.isError) return <ErrorState title="Não foi possível carregar o profissional" />;
  if (servicesQuery.isError) return <ErrorState title="Não foi possível carregar serviços" />;
  if (professionalServicesQuery.isError) return <ErrorState title="Não foi possível carregar serviços do profissional" />;
  if (!form) return <ErrorState title="Profissional não encontrado" />;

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
                if (!confirm("Inativar profissional? Isso cancela bookings futuros e envia email.")) return;
                deactivateMutation.mutate();
              }}
              disabled={deactivateMutation.isPending}
            >
              Inativar
            </Button>
          ) : (
            <Button type="button" onClick={() => activateMutation.mutate()} disabled={activateMutation.isPending}>
              Ativar
            </Button>
          )}
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Editar</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <Input value={form.name} onChange={(e) => setDraft({ ...(form as any), name: e.target.value })} placeholder="Nome" />
          <Input value={form.slug} onChange={(e) => setDraft({ ...(form as any), slug: e.target.value })} placeholder="Slug" />
          <Input value={form.bio} onChange={(e) => setDraft({ ...(form as any), bio: e.target.value })} placeholder="Bio" />
          <Input value={form.avatarUrl} onChange={(e) => setDraft({ ...(form as any), avatarUrl: e.target.value })} placeholder="Avatar URL" />
          <Input value={form.tags} onChange={(e) => setDraft({ ...(form as any), tags: e.target.value })} placeholder="Tags (vírgula)" />
          <Input value={form.whatsappPhone} onChange={(e) => setDraft({ ...(form as any), whatsappPhone: e.target.value })} placeholder="WhatsApp phone" />
          <Input value={form.whatsappUrl} onChange={(e) => setDraft({ ...(form as any), whatsappUrl: e.target.value })} placeholder="WhatsApp URL" />
          <Input value={form.instagramUrl} onChange={(e) => setDraft({ ...(form as any), instagramUrl: e.target.value })} placeholder="Instagram URL" />
          <Input value={form.userId} onChange={(e) => setDraft({ ...(form as any), userId: e.target.value })} placeholder="UserId" />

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

      <Card>
        <CardHeader>
          <CardTitle>Acesso do profissional</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {query.data!.userId ? (
            <div className="text-sm text-muted-foreground">
              Já vinculado ao userId: <span className="font-mono text-xs">{query.data!.userId}</span>
            </div>
          ) : (
            <>
              <div className="grid gap-3 md:grid-cols-3">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Nome (opcional)</label>
                  <Input value={accountDraft.name} onChange={(e) => setAccountDraft((d) => ({ ...d, name: e.target.value }))} placeholder="Nome do usuário" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Email</label>
                  <Input value={accountDraft.email} onChange={(e) => setAccountDraft((d) => ({ ...d, email: e.target.value }))} placeholder="email@exemplo.com" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Senha</label>
                  <Input
                    type="password"
                    value={accountDraft.password}
                    onChange={(e) => setAccountDraft((d) => ({ ...d, password: e.target.value }))}
                    placeholder="mín. 6 caracteres"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={() => createAccountMutation.mutate()}
                  disabled={!accountDraft.email || accountDraft.password.length < 6 || createAccountMutation.isPending}
                >
                  Criar conta (login do profissional)
                </Button>
                <div className="text-xs text-muted-foreground self-center">
                  Depois, faça login em <span className="font-mono">/login</span> com esse email/senha.
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Serviços e preços</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-3 md:grid-cols-4">
            <div className="space-y-1 md:col-span-2">
              <label className="text-xs text-muted-foreground">Adicionar serviço</label>
              <select
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={serviceDraft.serviceId}
                onChange={(e) => setServiceDraft((d) => ({ ...d, serviceId: e.target.value }))}
                disabled={createServiceMutation.isPending}
              >
                <option value="">Selecione...</option>
                {availableToAdd.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">priceCents</label>
              <Input
                value={String(serviceDraft.priceCents)}
                onChange={(e) => setServiceDraft((d) => ({ ...d, priceCents: Number(e.target.value) }))}
              />
              <div className="text-xs text-muted-foreground">{formatCurrencyBRL(Number(serviceDraft.priceCents))}</div>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">durationMinutes</label>
              <Input
                value={String(serviceDraft.durationMinutes)}
                onChange={(e) => setServiceDraft((d) => ({ ...d, durationMinutes: Number(e.target.value) }))}
              />
            </div>
            <div className="space-y-1 md:col-span-3">
              <label className="text-xs text-muted-foreground">descriptionOverride (opcional)</label>
              <Input
                value={serviceDraft.descriptionOverride}
                onChange={(e) => setServiceDraft((d) => ({ ...d, descriptionOverride: e.target.value }))}
              />
            </div>
            <div className="flex items-end">
              <Button
                type="button"
                onClick={() => createServiceMutation.mutate()}
                disabled={!serviceDraft.serviceId || createServiceMutation.isPending}
              >
                Adicionar
              </Button>
            </div>
          </div>

          {(professionalServicesQuery.data?.length ?? 0) === 0 ? (
            <div className="text-sm text-muted-foreground">Nenhum serviço configurado ainda.</div>
          ) : (
            <div className="grid gap-3">
              {professionalServicesQuery.data!.map((ps) => (
                <Card key={ps.id}>
                  <CardHeader>
                    <CardTitle className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                      <span>{ps.service.name}</span>
                      <span className="text-sm text-muted-foreground">{ps.isActive ? "ATIVO" : "INATIVO"}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-2 text-sm text-muted-foreground md:grid-cols-4">
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground">priceCents</label>
                      <Input
                        defaultValue={String(ps.priceCents)}
                        onBlur={(e) =>
                          updateServiceMutation.mutate({ id: ps.id, patch: { priceCents: Number(e.target.value) } })
                        }
                      />
                      <div className="text-xs">{formatCurrencyBRL(ps.priceCents)}</div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground">durationMinutes</label>
                      <Input
                        defaultValue={String(ps.durationMinutes ?? ps.service.baseDurationMinutes ?? 60)}
                        onBlur={(e) =>
                          updateServiceMutation.mutate({ id: ps.id, patch: { durationMinutes: Number(e.target.value) } })
                        }
                      />
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <label className="text-xs text-muted-foreground">descriptionOverride</label>
                      <Input
                        defaultValue={ps.descriptionOverride ?? ""}
                        onBlur={(e) =>
                          updateServiceMutation.mutate({
                            id: ps.id,
                            patch: { descriptionOverride: e.target.value || null },
                          })
                        }
                      />
                    </div>
                    <div className="flex flex-wrap items-end gap-2 md:col-span-4">
                      <Button
                        type="button"
                        variant={ps.isActive ? "destructive" : "default"}
                        onClick={() =>
                          updateServiceMutation.mutate({ id: ps.id, patch: { isActive: !ps.isActive } })
                        }
                        disabled={updateServiceMutation.isPending}
                      >
                        {ps.isActive ? "Desativar" : "Ativar"}
                      </Button>
                      <span className="text-xs text-muted-foreground">slug: {ps.service.slug}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
