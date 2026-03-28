"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useMutation, useQuery } from "@tanstack/react-query";
import { requestMagicLink } from "@/modules/client-auth/client-auth.api";
import { listClientBookings, type Booking as BookingBase } from "@/modules/booking/booking.api";
import { getClientToken, setClientToken, clearClientToken } from "@/modules/client-auth/client-token";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { LoadingState, EmptyState, ErrorState } from "@/shared/components/states";
import { formatDateTimeBR } from "@/shared/lib/format";

type Booking = BookingBase & {
  professional?: { name: string; slug: string };
  service?: { name: string };
  payments?: Array<{ id: string; status: string; method: string }>;
};

function lastPaymentStatus(b: Booking) {
  const p = b.payments?.[0];
  return p ? `${p.method} • ${p.status}` : "Sem pagamento";
}

export function ClientPortalPageClient() {
  const router = useRouter();
  const search = useSearchParams();
  const tokenParam = search.get("token");

  const [email, setEmail] = useState("");
  const token = useMemo(() => getClientToken(), [tokenParam]);

  useEffect(() => {
    if (!tokenParam) return;
    setClientToken(tokenParam);
    toast.success("Token salvo. Você já pode ver seus agendamentos.");
    router.replace("/meus-agendamentos");
  }, [tokenParam, router]);

  const magicLinkMutation = useMutation({
    mutationFn: async () => requestMagicLink(email),
    onSuccess: () => toast.success("Enviamos um link para seu email."),
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Não foi possível enviar o link"),
  });

  const bookingsQuery = useQuery({
    queryKey: ["clientBookings"],
    queryFn: () => listClientBookings(token ?? ""),
    enabled: !!token,
  });

  if (!token) {
    return (
      <div className="space-y-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">Meus agendamentos</h1>
          <p className="text-sm text-muted-foreground">
            Para acessar, solicite um link por email (magic link).
          </p>
        </header>

        <Card>
          <CardHeader>
            <CardTitle>Receber link de acesso</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              type="email"
            />
            <Button
              type="button"
              onClick={() => magicLinkMutation.mutate()}
              disabled={!email || magicLinkMutation.isPending}
            >
              Enviar link
            </Button>
            <p className="text-xs text-muted-foreground">
              O token vem no email. Ao abrir o link, ele será salvo neste navegador.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (bookingsQuery.isLoading) return <LoadingState title="Carregando agendamentos..." />;
  if (bookingsQuery.isError) return <ErrorState title="Não foi possível carregar seus agendamentos" />;

  const upcoming = (bookingsQuery.data?.upcoming ?? []) as Booking[];
  const history = (bookingsQuery.data?.history ?? []) as Booking[];

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">Meus agendamentos</h1>
          <p className="text-sm text-muted-foreground">Próximos e histórico.</p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            clearClientToken();
            toast.success("Sessão encerrada");
            router.replace("/meus-agendamentos");
          }}
        >
          Sair
        </Button>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Próximos</h2>
        {!upcoming.length ? (
          <EmptyState title="Sem agendamentos futuros" description="Que tal agendar uma sessão?" />
        ) : (
          <div className="grid gap-3">
            {upcoming.map((b) => (
              <Card key={b.id}>
                <CardHeader>
                  <CardTitle className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                    <span>{b.service?.name ?? "Serviço"}</span>
                    <span className="text-sm text-muted-foreground">{formatDateTimeBR(b.startAt)}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
                  <div>
                    <div>Profissional: {b.professional?.name ?? "—"}</div>
                    <div>Status: {b.status}</div>
                    <div>Pagamento: {lastPaymentStatus(b)}</div>
                  </div>
                  <Button asChild>
                    <Link href={`/meus-agendamentos/${encodeURIComponent(b.id)}`}>Ver detalhes</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Histórico</h2>
        {!history.length ? (
          <EmptyState title="Sem histórico ainda" />
        ) : (
          <div className="grid gap-3">
            {history.map((b) => (
              <Card key={b.id}>
                <CardHeader>
                  <CardTitle className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                    <span>{b.service?.name ?? "Serviço"}</span>
                    <span className="text-sm text-muted-foreground">{formatDateTimeBR(b.startAt)}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
                  <div>
                    <div>Profissional: {b.professional?.name ?? "—"}</div>
                    <div>Status: {b.status}</div>
                    <div>Pagamento: {lastPaymentStatus(b)}</div>
                  </div>
                  <Button asChild variant="outline">
                    <Link href={`/meus-agendamentos/${encodeURIComponent(b.id)}`}>Ver detalhes</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

