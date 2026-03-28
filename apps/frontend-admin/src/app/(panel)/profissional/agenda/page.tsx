"use client";

import { useMemo, useState } from "react";
import { DateTime } from "luxon";
import { toast } from "sonner";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useSession } from "@/modules/auth/use-session";
import { cancelMyBooking, listMyBookings, setMyBookingStatus } from "@/modules/bookings/professional-bookings.api";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { LoadingState, EmptyState, ErrorState } from "@/shared/components/states";
import { formatCurrencyBRL, formatDateTimeBR } from "@/shared/lib/format";

const tz = "America/Sao_Paulo";

function weekdayLabel(dt: DateTime) {
  return dt.setLocale("pt-BR").toFormat("ccc");
}

export default function ProfessionalAgendaPage() {
  const session = useSession();
  const [view, setView] = useState<"day" | "week">("day");
  const [date, setDate] = useState(() => DateTime.now().setZone(tz).toFormat("yyyy-LL-dd"));
  const [statusFilter, setStatusFilter] = useState<string>("");

  const range = useMemo(() => {
    const base = DateTime.fromFormat(date, "yyyy-LL-dd", { zone: tz }).setLocale("pt-BR");
    const start = view === "day" ? base.startOf("day") : base.startOf("week");
    const end = view === "day" ? base.endOf("day") : base.endOf("week");
    return { startAt: start.toISO()!, endAt: end.toISO()!, start, end };
  }, [date, view]);

  const query = useQuery({
    queryKey: ["myBookings", range.startAt, range.endAt],
    queryFn: () => listMyBookings({ startAt: range.startAt, endAt: range.endAt }),
    enabled: session.data?.role === "PROFESSIONAL",
  });

  const statusMutation = useMutation({
    mutationFn: (input: { id: string; status: "COMPLETED" | "NO_SHOW" }) => setMyBookingStatus(input),
    onSuccess: async () => {
      toast.success("Status atualizado");
      await query.refetch();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Não foi possível atualizar"),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => cancelMyBooking({ id }),
    onSuccess: async () => {
      toast.success("Agendamento cancelado");
      await query.refetch();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Não foi possível cancelar"),
  });

  if (session.isLoading) return <LoadingState title="Carregando..." />;
  if (!session.data) return <ErrorState title="Não autenticado" />;
  if (session.data.role !== "PROFESSIONAL") {
    return <ErrorState title="Acesso restrito" description="Apenas PROFESSIONAL." />;
  }

  if (query.isLoading) return <LoadingState title="Carregando agenda..." />;
  if (query.isError) return <ErrorState title="Não foi possível carregar agenda" />;

  const all = query.data ?? [];
  const counts = all.reduce<Record<string, number>>((acc, b) => {
    acc[b.status] = (acc[b.status] ?? 0) + 1;
    return acc;
  }, {});
  const items = all.filter((b) => !statusFilter || b.status === statusFilter);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Agenda</h1>
          <p className="text-sm text-muted-foreground">
            {view === "day"
              ? `Dia ${range.start.toFormat("dd/LL")}`
              : `Semana ${weekdayLabel(range.start)} ${range.start.toFormat("dd/LL")} → ${weekdayLabel(range.end)} ${range.end.toFormat("dd/LL")}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select className="h-10 rounded-md border bg-background px-3 text-sm" value={view} onChange={(e) => setView(e.target.value as any)}>
            <option value="day">Dia</option>
            <option value="week">Semana</option>
          </select>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <select
            className="h-10 rounded-md border bg-background px-3 text-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Todos status</option>
            <option value="PENDING">PENDING</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELED">CANCELED</option>
            <option value="NO_SHOW">NO_SHOW</option>
          </select>
          <Button type="button" variant="outline" onClick={() => query.refetch()}>
            Atualizar
          </Button>
        </div>
      </header>

      <div className="grid gap-3 md:grid-cols-5">
        {(["PENDING", "CONFIRMED", "COMPLETED", "CANCELED", "NO_SHOW"] as const).map((s) => (
          <button
            key={s}
            type="button"
            className={`rounded-xl border bg-card p-4 text-left hover:bg-accent/20 ${statusFilter === s ? "border-foreground" : ""}`}
            onClick={() => setStatusFilter((prev) => (prev === s ? "" : s))}
          >
            <div className="text-xs text-muted-foreground">{s}</div>
            <div className="text-2xl font-semibold">{counts[s] ?? 0}</div>
          </button>
        ))}
      </div>

      {!items.length ? (
        <EmptyState title="Sem bookings no período" />
      ) : (
        <div className="grid gap-3">
          {items.map((b) => (
            <Card key={b.id}>
              <CardHeader>
                <CardTitle className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                  <span>{b.service.name}</span>
                  <span className="text-sm text-muted-foreground">{formatDateTimeBR(b.startAt, tz)}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div>Cliente: <span className="font-medium text-foreground">{b.clientName}</span></div>
                    <div>Telefone: {b.clientPhone}</div>
                    <div>Status: <span className="font-medium text-foreground">{b.status}</span></div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-foreground">{formatCurrencyBRL(b.priceCents)}</div>
                    <div className="text-xs text-muted-foreground">
                      {b.payments?.[0] ? `${b.payments[0].method} • ${b.payments[0].status}` : "Sem pagamento"}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => statusMutation.mutate({ id: b.id, status: "COMPLETED" })}
                    disabled={statusMutation.isPending}
                  >
                    Marcar COMPLETED
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => statusMutation.mutate({ id: b.id, status: "NO_SHOW" })}
                    disabled={statusMutation.isPending}
                  >
                    Marcar NO_SHOW
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => {
                      if (!confirm("Cancelar este agendamento?")) return;
                      cancelMutation.mutate(b.id);
                    }}
                    disabled={cancelMutation.isPending || b.status === "CANCELED" || b.status === "COMPLETED"}
                  >
                    Cancelar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
