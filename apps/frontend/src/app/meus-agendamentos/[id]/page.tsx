"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { DateTime } from "luxon";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  cancelClientBooking,
  getBookingSlots,
  getClientBooking,
  rescheduleClientBooking,
} from "@/modules/booking/booking.api";
import { getClientToken } from "@/modules/client-auth/client-token";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Modal } from "@/shared/components/ui/modal";
import { LoadingState, ErrorState } from "@/shared/components/states";
import { formatDateTimeBR } from "@/shared/lib/format";
import { ApiError } from "@/shared/lib/http";

export default function ClientBookingDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;
  const token = useMemo(() => getClientToken(), []);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState(
    DateTime.now().plus({ days: 1 }).toFormat("yyyy-LL-dd"),
  );

  const bookingQuery = useQuery({
    queryKey: ["clientBooking", id],
    queryFn: () => getClientBooking(token ?? "", id),
    enabled: !!token,
  });

  const slotsQuery = useQuery({
    queryKey: ["rescheduleSlots", id, rescheduleDate],
    queryFn: async () => {
      const booking = bookingQuery.data as any;
      return getBookingSlots({
        professionalSlug: booking.professional.slug,
        serviceId: booking.serviceId,
        date: rescheduleDate,
        tz: "America/Sao_Paulo",
      });
    },
    enabled: !!token && bookingQuery.isSuccess && rescheduleOpen,
  });

  const cancelMutation = useMutation({
    mutationFn: () => cancelClientBooking(token ?? "", id, cancelReason || undefined),
    onSuccess: () => {
      toast.success("Agendamento cancelado");
      setCancelOpen(false);
      bookingQuery.refetch().catch(() => {});
    },
    onError: (err) => {
      if (err instanceof ApiError && err.body && typeof err.body.message === "string") {
        toast.error(err.body.message);
        return;
      }
      toast.error(err instanceof Error ? err.message : "Não foi possível cancelar");
    },
  });

  const rescheduleMutation = useMutation({
    mutationFn: (newStartAt: string) => rescheduleClientBooking(token ?? "", id, newStartAt),
    onSuccess: () => {
      toast.success("Agendamento reagendado");
      setRescheduleOpen(false);
      bookingQuery.refetch().catch(() => {});
    },
    onError: (err) => {
      if (err instanceof ApiError && err.body && typeof err.body.message === "string") {
        toast.error(err.body.message);
        return;
      }
      toast.error(err instanceof Error ? err.message : "Não foi possível reagendar");
    },
  });

  if (!token) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Agendamento</h1>
        <p className="text-sm text-muted-foreground">
          Você precisa estar autenticado. Solicite o link em{" "}
          <Link href="/meus-agendamentos" className="underline underline-offset-4">
            meus agendamentos
          </Link>
          .
        </p>
      </div>
    );
  }

  if (bookingQuery.isLoading) return <LoadingState title="Carregando agendamento..." />;
  if (bookingQuery.isError) return <ErrorState title="Agendamento não encontrado" />;

  const b = bookingQuery.data as any;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Agendamento</h1>
          <p className="text-sm text-muted-foreground">{formatDateTimeBR(b.startAt)}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/meus-agendamentos">Voltar</Link>
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Detalhes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <div>Serviço: <span className="font-medium text-foreground">{b.service?.name ?? b.serviceId}</span></div>
          <div>Profissional: <span className="font-medium text-foreground">{b.professional?.name ?? "—"}</span></div>
          <div>Status: <span className="font-medium text-foreground">{b.status}</span></div>
          <div>Pagamento: <span className="font-medium text-foreground">{b.payments?.[0]?.status ?? "—"}</span></div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => setRescheduleOpen(true)}>
          Reagendar
        </Button>
        <Button type="button" variant="destructive" onClick={() => setCancelOpen(true)}>
          Cancelar
        </Button>
        {b.status === "COMPLETED" && (
          <Button asChild>
            <Link href={`/avaliar/${encodeURIComponent(b.id)}`}>Avaliar atendimento</Link>
          </Button>
        )}
      </div>

      <Modal
        open={cancelOpen}
        title="Cancelar agendamento"
        onClose={() => setCancelOpen(false)}
        footer={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setCancelOpen(false)}>
              Voltar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => cancelMutation.mutate()}
              disabled={cancelMutation.isPending}
            >
              Confirmar cancelamento
            </Button>
          </div>
        }
      >
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>Motivo (opcional):</p>
          <Input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
        </div>
      </Modal>

      <Modal
        open={rescheduleOpen}
        title="Reagendar"
        onClose={() => setRescheduleOpen(false)}
        footer={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setRescheduleOpen(false)}>
              Voltar
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Data</label>
            <Input type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} />
          </div>

          {slotsQuery.isLoading ? (
            <LoadingState title="Carregando horários..." />
          ) : slotsQuery.isError ? (
            <ErrorState title="Não foi possível carregar horários" />
          ) : (
            <div className="grid gap-2 md:grid-cols-2">
              {(slotsQuery.data?.slots ?? []).map((iso: string) => (
                <Button
                  key={iso}
                  type="button"
                  variant="outline"
                  onClick={() => rescheduleMutation.mutate(iso)}
                  disabled={rescheduleMutation.isPending}
                >
                  {formatDateTimeBR(iso)}
                </Button>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

