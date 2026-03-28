"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { getServiceBySlug } from "@/modules/services/services.api";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { LoadingState, ErrorState } from "@/shared/components/states";
import { track } from "@/shared/lib/analytics";

export function ServiceDetailsPageClient() {
  const params = useParams<{ slug: string }>();
  const search = useSearchParams();
  const slug = params.slug;
  const serviceIdFromQuery = search.get("serviceId");

  const query = useQuery({
    queryKey: ["service", slug],
    queryFn: () => getServiceBySlug(slug),
  });

  if (query.isLoading) return <LoadingState title="Carregando serviço..." />;
  if (query.isError) return <ErrorState title="Serviço não encontrado" />;

  const service = query.data!;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">{service.name}</h1>
        <p className="text-sm text-muted-foreground">
          {service.description ?? "Agende com nossos profissionais verificados."}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link
              href={`/agendar?serviceId=${encodeURIComponent(serviceIdFromQuery ?? service.id)}`}
              onClick={() => track("start_booking", { source: "service_details", slug })}
            >
              Agendar este serviço
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/profissionais">Ver profissionais</Link>
          </Button>
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Como funciona</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>1) Escolha um profissional e horário disponível.</p>
          <p>2) Confirme seus dados.</p>
          <p>3) Realize o pagamento e aguarde a confirmação.</p>
        </CardContent>
      </Card>
    </div>
  );
}

