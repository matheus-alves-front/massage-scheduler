"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { listProfessionals } from "@/modules/professionals/professionals.api";
import { listServices } from "@/modules/services/services.api";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { LoadingState, EmptyState, ErrorState } from "@/shared/components/states";
import { track } from "@/shared/lib/analytics";

export function ProfessionalsPageClient() {
  const router = useRouter();
  const search = useSearchParams();
  const selectedServiceId = search.get("serviceId") ?? "";

  const servicesQuery = useQuery({
    queryKey: ["services", "public", "forFilter"],
    queryFn: () => listServices({ page: 1, pageSize: 100 }),
  });

  const professionalsQuery = useQuery({
    queryKey: ["professionals", "public", { serviceId: selectedServiceId || undefined }],
    queryFn: () =>
      listProfessionals({
        page: 1,
        pageSize: 50,
        serviceId: selectedServiceId || undefined,
      }),
  });

  const serviceOptions = useMemo(
    () => servicesQuery.data?.items ?? [],
    [servicesQuery.data],
  );

  const setServiceId = (serviceId: string) => {
    const params = new URLSearchParams(search.toString());
    if (serviceId) params.set("serviceId", serviceId);
    else params.delete("serviceId");
    router.push(`/profissionais${params.toString() ? `?${params.toString()}` : ""}`);
  };

  if (professionalsQuery.isLoading) return <LoadingState title="Carregando profissionais..." />;
  if (professionalsQuery.isError) return <ErrorState title="Não foi possível carregar profissionais" />;

  const items = professionalsQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Profissionais</h1>
          <p className="text-sm text-muted-foreground">
            Escolha um profissional e veja serviços, preços e avaliações.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-xs text-muted-foreground">Filtrar por serviço</label>
          <select
            className="h-10 rounded-md border bg-background px-3 text-sm"
            value={selectedServiceId}
            onChange={(e) => setServiceId(e.target.value)}
          >
            <option value="">Todos</option>
            {serviceOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      {!items.length ? (
        <EmptyState
          title="Nenhum profissional encontrado"
          description="Tente remover o filtro ou escolha outro serviço."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((p) => (
            <Card key={p.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-3">
                  <span>{p.name}</span>
                  <Button asChild size="sm">
                    <Link
                      href={`/agendar?professionalSlug=${encodeURIComponent(p.slug)}${selectedServiceId ? `&serviceId=${encodeURIComponent(selectedServiceId)}` : ""}`}
                      onClick={() =>
                        track("start_booking", {
                          source: "professionals_list",
                          professionalSlug: p.slug,
                        })
                      }
                    >
                      Agendar
                    </Link>
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                <p>{p.bio ?? "Profissional verificado."}</p>
                {!!p.tags?.length && (
                  <div className="flex flex-wrap gap-2">
                    {p.tags.slice(0, 6).map((t) => (
                      <span key={t} className="rounded-full border bg-background px-2 py-0.5 text-xs">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                <Link
                  href={`/profissionais/${p.slug}`}
                  className="inline-block text-sm text-foreground underline underline-offset-4"
                >
                  Ver perfil
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

