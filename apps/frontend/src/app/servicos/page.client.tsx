"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { listServices } from "@/modules/services/services.api";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { LoadingState, EmptyState, ErrorState } from "@/shared/components/states";

export function ServicesPageClient() {
  const query = useQuery({
    queryKey: ["services", "public"],
    queryFn: () => listServices({ page: 1, pageSize: 100 }),
  });

  if (query.isLoading) return <LoadingState title="Carregando serviços..." />;
  if (query.isError) return <ErrorState title="Não foi possível carregar os serviços" />;

  const items = query.data?.items ?? [];
  if (!items.length) return <EmptyState title="Sem serviços cadastrados" />;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Serviços</h1>
        <p className="text-sm text-muted-foreground">
          Conheça nosso catálogo e inicie seu agendamento.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {items.map((s) => (
          <Link key={s.id} href={`/servicos/${s.slug}`} className="block">
            <Card className="hover:bg-accent/20">
              <CardHeader>
                <CardTitle>{s.name}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {s.description ?? "Sessão com profissional verificado."}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

