"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
import { useMutation, useQuery } from "@tanstack/react-query";
import { DateTime } from "luxon";
import { listServices } from "@/modules/services/services.api";
import { listProfessionals, getProfessionalBySlug } from "@/modules/professionals/professionals.api";
import { createBooking, getBookingSlots } from "@/modules/booking/booking.api";
import {
  createPayment,
  getPaymentMethods,
  getPaymentStatus,
  type ProviderPayload,
} from "@/modules/payments/payments.api";
import { PixCheckout } from "@/modules/payments/components/pix-checkout";
import { CardCheckout } from "@/modules/payments/components/card-checkout";
import { ApplePayCheckout } from "@/modules/payments/components/apple-pay-checkout";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { LoadingState, EmptyState, ErrorState } from "@/shared/components/states";
import { formatCurrencyBRL, formatDateTimeBR } from "@/shared/lib/format";
import { env } from "@/shared/lib/env";
import { track } from "@/shared/lib/analytics";
import { apiUrl } from "@/shared/lib/http";

const tz = "America/Sao_Paulo";

const clientSchema = z
  .object({
    clientName: z.string().min(2, "Nome é obrigatório"),
    clientPhone: z.string().min(8, "Telefone é obrigatório"),
    clientEmail: z.string().email("Email inválido").optional().or(z.literal("")),
    notes: z.string().optional(),
    acceptPolicies: z.literal(true, {
      errorMap: () => ({ message: "Você precisa aceitar as políticas" }),
    }),
  })
  .transform((v) => ({
    ...v,
    clientEmail: v.clientEmail?.trim() ? v.clientEmail.trim() : undefined,
  }));

type Method = "PIX" | "CARD" | "APPLE_PAY";

export function BookingWizardPageClient() {
  const router = useRouter();
  const search = useSearchParams();

  const professionalSlug = search.get("professionalSlug") ?? "";
  const serviceId = search.get("serviceId") ?? "";
  const startAt = search.get("startAt") ?? "";
  const bookingId = search.get("bookingId") ?? "";
  const method = (search.get("method") as Method | null) ?? null;

  const [selectedDate, setSelectedDate] = useState(() =>
    DateTime.now().setZone(tz).plus({ days: 1 }).toFormat("yyyy-LL-dd"),
  );

  const [clientForm, setClientForm] = useState({
    clientName: "",
    clientPhone: "",
    clientEmail: "",
    notes: "",
    acceptPolicies: false,
  });

  const [providerPayload, setProviderPayload] = useState<ProviderPayload | null>(null);
  const [trackedPaymentSuccess, setTrackedPaymentSuccess] = useState(false);
  const [applePaySupported, setApplePaySupported] = useState(false);

  const setParams = (patch: Record<string, string | undefined>) => {
    const params = new URLSearchParams(search.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (!v) params.delete(k);
      else params.set(k, v);
    }
    router.push(`/agendar${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const servicesQuery = useQuery({
    queryKey: ["services", "public"],
    queryFn: () => listServices({ page: 1, pageSize: 100 }),
  });

  const professionalsQuery = useQuery({
    queryKey: ["professionals", "public", { serviceId: serviceId || undefined }],
    queryFn: () => listProfessionals({ page: 1, pageSize: 50, serviceId: serviceId || undefined }),
    enabled: !professionalSlug,
  });

  const professionalQuery = useQuery({
    queryKey: ["professional", professionalSlug],
    queryFn: () => getProfessionalBySlug(professionalSlug),
    enabled: !!professionalSlug,
  });

  const slotsQuery = useQuery({
    queryKey: ["slots", { professionalSlug, serviceId, selectedDate, tz }],
    queryFn: () => getBookingSlots({ professionalSlug, serviceId, date: selectedDate, tz }),
    enabled: !!professionalSlug && !!serviceId && !bookingId,
  });

  const createBookingMutation = useMutation({
    mutationFn: async () => {
      const parsed = clientSchema.safeParse(clientForm);
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Dados inválidos");
      if (!startAt) throw new Error("Selecione um horário");
      return createBooking({
        professionalSlug,
        serviceId,
        startAt,
        clientName: parsed.data.clientName,
        clientPhone: parsed.data.clientPhone,
        clientEmail: parsed.data.clientEmail,
        notes: parsed.data.notes,
      });
    },
    onSuccess: (booking) => {
      toast.success("Agendamento criado. Escolha o método de pagamento.");
      setParams({ bookingId: booking.id });
      track("start_booking", { source: "wizard_create_booking", bookingId: booking.id });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Não foi possível criar o agendamento");
    },
  });

  const createPaymentMutation = useMutation({
    mutationFn: async (m: Method) => {
      if (!bookingId) throw new Error("Booking inválido");
      const res = await createPayment({ bookingId, method: m });
      setProviderPayload(res.providerPayload);
      return res;
    },
    onSuccess: (_, m) => {
      toast.success("Pagamento iniciado");
      setParams({ method: m });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Não foi possível iniciar pagamento");
    },
  });

  const methodsQuery = useQuery({
    queryKey: ["paymentMethods"],
    queryFn: getPaymentMethods,
    retry: 0,
  });

  const paymentQuery = useQuery({
    queryKey: ["paymentStatus", bookingId],
    queryFn: () => getPaymentStatus(bookingId),
    enabled: !!bookingId,
    refetchInterval: (q) => {
      const status = q.state.data?.status;
      if (!status) return 2000;
      return status === "PAID" ? false : 3000;
    },
  });

  useEffect(() => {
    if (!bookingId) return;
    if (trackedPaymentSuccess) return;
    if (paymentQuery.data?.status !== "PAID") return;
    setTrackedPaymentSuccess(true);
    const props = { bookingId, method: method ?? providerPayload?.provider };
    track("payment_success", props);
    track("payment_approved", props);
  }, [bookingId, trackedPaymentSuccess, paymentQuery.data?.status, method, providerPayload?.provider]);

  useEffect(() => {
    try {
      const w = window as any;
      const ok =
        typeof w !== "undefined" &&
        !!w.ApplePaySession &&
        (typeof w.ApplePaySession.canMakePayments !== "function" || w.ApplePaySession.canMakePayments());
      setApplePaySupported(Boolean(ok));
    } catch {
      setApplePaySupported(false);
    }
  }, []);

  const selectedService = useMemo(() => {
    const list = servicesQuery.data?.items ?? [];
    return list.find((s) => s.id === serviceId) ?? null;
  }, [servicesQuery.data, serviceId]);

  const wizardStep = useMemo(() => {
    if (!professionalSlug) return "chooseProfessional";
    if (!serviceId) return "chooseService";
    if (!startAt) return "chooseSlot";
    if (!bookingId) return "clientInfo";
    return "checkout";
  }, [professionalSlug, serviceId, startAt, bookingId]);

  const simulatePaid = async () => {
    if (!env.enableMockPayments) return;
    if (!providerPayload?.providerPaymentId) return;
    try {
      await fetch(apiUrl("/webhooks/payments/mock"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: `evt_mock_${bookingId}`,
          providerPaymentId: providerPayload.providerPaymentId,
          status: "PAID",
        }),
      });
      toast.success("Webhook mock enviado (PAID)");
    } catch {
      toast.error("Falha ao enviar webhook mock");
    }
  };

  const availableMethods = useMemo(() => {
    const raw = methodsQuery.data?.methods ?? (["PIX", "CARD", "APPLE_PAY"] as Method[]);
    return raw.filter((m) => m !== "APPLE_PAY" || applePaySupported);
  }, [methodsQuery.data?.methods, applePaySupported]);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Agendar</h1>
        <p className="text-sm text-muted-foreground">
          Escolha profissional, serviço e um horário realmente disponível.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Resumo</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm text-muted-foreground md:grid-cols-2">
          <div>
            Profissional:{" "}
            <span className="font-medium text-foreground">
              {professionalSlug || "—"}
            </span>
          </div>
          <div>
            Serviço:{" "}
            <span className="font-medium text-foreground">
              {selectedService?.name ?? (serviceId ? serviceId : "—")}
            </span>
          </div>
          <div>
            Horário:{" "}
            <span className="font-medium text-foreground">
              {startAt ? formatDateTimeBR(startAt, tz) : "—"}
            </span>
          </div>
          <div>
            Booking ID:{" "}
            <span className="font-medium text-foreground">
              {bookingId || "—"}
            </span>
          </div>
        </CardContent>
      </Card>

      {wizardStep === "chooseProfessional" && (
        <Card>
          <CardHeader>
            <CardTitle>1) Escolha o profissional</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2 md:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Filtrar por serviço</label>
                <select
                  className="h-10 rounded-md border bg-background px-3 text-sm"
                  value={serviceId}
                  onChange={(e) => setParams({ serviceId: e.target.value || undefined })}
                >
                  <option value="">Todos</option>
                  {(servicesQuery.data?.items ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end justify-end">
                <Link
                  href="/profissionais"
                  className="text-sm text-muted-foreground underline underline-offset-4"
                >
                  Ver catálogo completo →
                </Link>
              </div>
            </div>

            {professionalsQuery.isLoading ? (
              <LoadingState title="Carregando profissionais..." />
            ) : professionalsQuery.isError ? (
              <ErrorState title="Não foi possível carregar profissionais" />
            ) : (professionalsQuery.data?.items?.length ?? 0) === 0 ? (
              <EmptyState title="Nenhum profissional encontrado" />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {professionalsQuery.data!.items.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setParams({
                        professionalSlug: p.slug,
                        startAt: undefined,
                        bookingId: undefined,
                        method: undefined,
                      });
                      track("start_booking", {
                        source: "wizard_select_professional",
                        professionalSlug: p.slug,
                      });
                    }}
                    className="rounded-xl border bg-card p-4 text-left hover:bg-accent/20"
                  >
                    <div className="font-medium">{p.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {p.bio ?? "Profissional verificado."}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {wizardStep === "chooseService" && (
        <Card>
          <CardHeader>
            <CardTitle>2) Escolha o serviço</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {professionalQuery.isLoading ? (
              <LoadingState title="Carregando serviços do profissional..." />
            ) : professionalQuery.isError ? (
              <ErrorState title="Não foi possível carregar o profissional" />
            ) : (professionalQuery.data?.services?.length ?? 0) === 0 ? (
              <EmptyState title="Este profissional não tem serviços ativos" />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {professionalQuery.data!.services.map((ps) => (
                  <button
                    key={ps.id}
                    type="button"
                    className="rounded-xl border bg-card p-4 text-left hover:bg-accent/20"
                    onClick={() => setParams({ serviceId: ps.service.id })}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="font-medium">{ps.service.name}</div>
                      <div className="text-sm font-medium text-foreground">
                        {formatCurrencyBRL(ps.priceCents)}
                      </div>
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      {ps.descriptionOverride ?? ps.service.description ?? "Sessão personalizada."}
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <Button
                variant="outline"
                type="button"
                onClick={() =>
                  setParams({
                    professionalSlug: undefined,
                    serviceId: undefined,
                    startAt: undefined,
                    bookingId: undefined,
                    method: undefined,
                  })
                }
              >
                Voltar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {wizardStep === "chooseSlot" && (
        <Card>
          <CardHeader>
            <CardTitle>3) Escolha data e horário</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Data</label>
                <Input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
              </div>
              <Button
                variant="outline"
                type="button"
                onClick={() =>
                  setParams({
                    professionalSlug: undefined,
                    serviceId: undefined,
                    startAt: undefined,
                    bookingId: undefined,
                    method: undefined,
                  })
                }
              >
                Recomeçar
              </Button>
            </div>

            {slotsQuery.isLoading ? (
              <LoadingState title="Carregando horários..." />
            ) : slotsQuery.isError ? (
              <ErrorState title="Não foi possível carregar horários" />
            ) : (slotsQuery.data?.slots?.length ?? 0) === 0 ? (
              <EmptyState title="Sem horários disponíveis" description="Escolha outra data ou outro profissional." />
            ) : (
              <div className="grid gap-2 md:grid-cols-3">
                {slotsQuery.data!.slots.map((iso) => (
                  <button
                    key={iso}
                    type="button"
                    className="rounded-md border bg-background px-3 py-2 text-left text-sm hover:bg-accent/20"
                    onClick={() => setParams({ startAt: iso })}
                  >
                    {formatDateTimeBR(iso, tz)}
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {wizardStep === "clientInfo" && (
        <Card>
          <CardHeader>
            <CardTitle>4) Confirmar dados</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Nome</label>
                <Input value={clientForm.clientName} onChange={(e) => setClientForm((f) => ({ ...f, clientName: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Telefone</label>
                <Input value={clientForm.clientPhone} onChange={(e) => setClientForm((f) => ({ ...f, clientPhone: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Email (opcional)</label>
                <Input value={clientForm.clientEmail} onChange={(e) => setClientForm((f) => ({ ...f, clientEmail: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Observações (opcional)</label>
                <Input value={clientForm.notes} onChange={(e) => setClientForm((f) => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>

            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={clientForm.acceptPolicies}
                onChange={(e) => setClientForm((f) => ({ ...f, acceptPolicies: e.target.checked }))}
              />
              <span className="text-muted-foreground">
                Li e aceito as{" "}
                <Link href="/politicas" className="text-foreground underline underline-offset-4">
                  políticas
                </Link>{" "}
                de cancelamento e reagendamento.
              </span>
            </label>

            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => createBookingMutation.mutate()} disabled={createBookingMutation.isPending}>
                Confirmar agendamento
              </Button>
              <Button type="button" variant="outline" onClick={() => setParams({ startAt: undefined })} disabled={createBookingMutation.isPending}>
                Voltar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {wizardStep === "checkout" && (
        <Card>
          <CardHeader>
            <CardTitle>5) Checkout</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 md:grid-cols-3">
              {availableMethods.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`rounded-xl border bg-card p-4 text-left hover:bg-accent/20 ${method === m ? "border-foreground" : ""}`}
                  onClick={() => createPaymentMutation.mutate(m)}
                  disabled={createPaymentMutation.isPending}
                >
                  <div className="font-medium">{m === "PIX" ? "PIX" : m === "CARD" ? "Cartão" : "Apple Pay"}</div>
                  <div className="mt-1 text-sm text-muted-foreground">
                    {m === "PIX"
                      ? "QR / copia e cola"
                      : m === "CARD"
                        ? "Pagamento com cartão (provider)"
                        : "Aparece quando suportado"}
                  </div>
                </button>
              ))}
            </div>

            {providerPayload && (
              <Card>
                <CardHeader>
                  <CardTitle>Método: {method ?? "—"}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-muted-foreground">
                  {method === "PIX" ? (
                    <PixCheckout
                      providerPayload={providerPayload}
                      enableMockPayments={env.enableMockPayments}
                      onSimulatePaid={simulatePaid}
                    />
                  ) : method === "CARD" ? (
                    <CardCheckout
                      enableMockPayments={env.enableMockPayments}
                      onSimulatePaid={simulatePaid}
                    />
                  ) : (
                    <ApplePayCheckout
                      enableMockPayments={env.enableMockPayments}
                      onSimulatePaid={simulatePaid}
                    />
                  )}

                  <div className="rounded-lg border bg-background p-3">
                    <div className="font-medium text-foreground">Status</div>
                    <div>
                      {paymentQuery.isLoading
                        ? "Carregando..."
                        : paymentQuery.isError
                          ? "Erro ao consultar"
                          : paymentQuery.data?.status}
                    </div>
                  </div>

                  {paymentQuery.data?.status === "PAID" && (
                    <div className="rounded-lg border bg-green-50 p-3 text-green-700">
                      Pagamento aprovado! Seu agendamento foi confirmado.
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button asChild>
                      <Link href="/meus-agendamentos">Ir para meus agendamentos</Link>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setParams({
                          professionalSlug: undefined,
                          serviceId: undefined,
                          startAt: undefined,
                          bookingId: undefined,
                          method: undefined,
                        })
                      }
                    >
                      Novo agendamento
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
