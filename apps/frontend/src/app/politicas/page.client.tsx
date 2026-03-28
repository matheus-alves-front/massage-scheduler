"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { LoadingState, ErrorState } from "@/shared/components/states";
import { env } from "@/shared/lib/env";

type Policies = {
  cancelWindowHours: number;
  rescheduleWindowHours: number;
  noShowToleranceMinutes: number;
  timezone: string;
};

async function getPolicies(): Promise<Policies> {
  const res = await fetch(`${env.apiBaseUrl}/public/policies`, { cache: "no-store" });
  if (!res.ok) {
    return {
      cancelWindowHours: 24,
      rescheduleWindowHours: 24,
      noShowToleranceMinutes: 10,
      timezone: "America/Sao_Paulo",
    };
  }
  return (await res.json()) as Policies;
}

export function PoliciesPageClient() {
  const query = useQuery({ queryKey: ["policies"], queryFn: getPolicies });

  if (query.isLoading) return <LoadingState title="Carregando políticas..." />;
  if (query.isError) return <ErrorState title="Não foi possível carregar políticas" />;

  const p = query.data!;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Políticas</h1>
        <p className="text-sm text-muted-foreground">
          Regras do MVP (alinhadas ao backend).
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Cancelamento</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Permitido até{" "}
          <span className="font-medium text-foreground">{p.cancelWindowHours}h</span>{" "}
          antes do horário agendado.
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Reagendamento</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Permitido até{" "}
          <span className="font-medium text-foreground">{p.rescheduleWindowHours}h</span>{" "}
          antes do horário agendado.
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>No-show</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Tolerância de{" "}
          <span className="font-medium text-foreground">{p.noShowToleranceMinutes} min</span>.
          Horário base:{" "}
          <span className="font-medium text-foreground">{p.timezone}</span>.
        </CardContent>
      </Card>
    </div>
  );
}

