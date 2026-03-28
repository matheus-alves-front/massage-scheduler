"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  getProfessionalBySlug,
  type ProfessionalPublicDetails,
} from "@/modules/professionals/professionals.api";
import { listReviewsByProfessionalSlug } from "@/modules/reviews/reviews.api";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { LoadingState, EmptyState, ErrorState } from "@/shared/components/states";
import { formatCurrencyBRL, formatDateBR } from "@/shared/lib/format";
import { track } from "@/shared/lib/analytics";
import { env } from "@/shared/lib/env";

function whatsappUrlFromProfessional(p: ProfessionalPublicDetails) {
  if (p.whatsappUrl) return p.whatsappUrl;
  const raw = p.whatsappPhone ?? env.whatsappNumber ?? "";
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  return `https://wa.me/${digits}`;
}

export function ProfessionalDetailsPageClient() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [reviewsPage, setReviewsPage] = useState(1);
  const pageSize = 10;

  const professionalQuery = useQuery({
    queryKey: ["professional", slug],
    queryFn: () => getProfessionalBySlug(slug),
  });

  const reviewsQuery = useQuery({
    queryKey: ["reviews", "professional", slug, { page: reviewsPage, pageSize }],
    queryFn: () => listReviewsByProfessionalSlug({ slug, page: reviewsPage, pageSize }),
    enabled: professionalQuery.isSuccess,
  });

  const whatsappUrl = useMemo(() => {
    if (!professionalQuery.data) return "";
    return whatsappUrlFromProfessional(professionalQuery.data);
  }, [professionalQuery.data]);

  if (professionalQuery.isLoading) return <LoadingState title="Carregando profissional..." />;
  if (professionalQuery.isError) return <ErrorState title="Profissional não encontrado" />;

  const p = professionalQuery.data!;

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">{p.name}</h1>
            <p className="text-sm text-muted-foreground">{p.bio ?? "Profissional verificado."}</p>
            {!!p.tags?.length && (
              <div className="flex flex-wrap gap-2 pt-1">
                {p.tags.map((t) => (
                  <span key={t} className="rounded-full border bg-background px-2 py-0.5 text-xs">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {whatsappUrl && (
              <Button asChild>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => track("contact_click", { channel: "whatsapp", professionalSlug: slug })}
                >
                  WhatsApp
                </a>
              </Button>
            )}
            {p.instagramUrl && (
              <Button asChild variant="outline">
                <a
                  href={p.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => track("contact_click", { channel: "instagram", professionalSlug: slug })}
                >
                  Instagram
                </a>
              </Button>
            )}
            <Button asChild variant="secondary">
              <Link
                href={`/agendar?professionalSlug=${encodeURIComponent(p.slug)}`}
                onClick={() =>
                  track("start_booking", { source: "professional_profile", professionalSlug: slug })
                }
              >
                Agendar
              </Link>
            </Button>
          </div>
        </div>

        <div className="text-sm text-muted-foreground">
          Avaliação média:{" "}
          <span className="font-medium text-foreground">
            {p.ratingSummary.average.toFixed(1)}
          </span>{" "}
          ({p.ratingSummary.count} avaliações)
        </div>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Serviços e preços</h2>

        {!p.services.length ? (
          <EmptyState
            title="Sem serviços ativos"
            description="Este profissional ainda não ativou serviços para agendamento."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {p.services.map((ps) => (
              <Card key={ps.id}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between gap-3">
                    <span>{ps.service.name}</span>
                    <span className="text-sm font-medium">
                      {formatCurrencyBRL(ps.priceCents)}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-muted-foreground">
                  <p>
                    Duração:{" "}
                    {(ps.durationMinutes ?? ps.service.baseDurationMinutes ?? 60) + " min"}
                  </p>
                  <p>
                    {ps.descriptionOverride ?? ps.service.description ?? "Sessão personalizada."}
                  </p>
                  <Button asChild>
                    <Link
                      href={`/agendar?professionalSlug=${encodeURIComponent(p.slug)}&serviceId=${encodeURIComponent(ps.service.id)}`}
                      onClick={() =>
                        track("start_booking", {
                          source: "professional_service_select",
                          professionalSlug: slug,
                          serviceId: ps.service.id,
                        })
                      }
                    >
                      Selecionar
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Avaliações</h2>

        {reviewsQuery.isLoading ? (
          <LoadingState title="Carregando avaliações..." />
        ) : reviewsQuery.isError ? (
          <ErrorState title="Não foi possível carregar avaliações" />
        ) : (reviewsQuery.data?.items?.length ?? 0) === 0 ? (
          <EmptyState
            title="Sem avaliações ainda"
            description="Seja a primeira pessoa a avaliar após concluir um atendimento."
          />
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3">
              {reviewsQuery.data!.items.map((r) => (
                <Card key={r.id}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between gap-3">
                      <span>{r.rating} / 5</span>
                      <span className="text-sm text-muted-foreground">
                        {formatDateBR(r.createdAt)}
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    {r.comment ?? "Sem comentário."}
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                disabled={reviewsPage <= 1}
                onClick={() => setReviewsPage((p) => Math.max(1, p - 1))}
              >
                Anterior
              </Button>
              <div className="text-sm text-muted-foreground">
                Página {reviewsPage}
              </div>
              <Button
                variant="outline"
                disabled={(reviewsQuery.data?.items?.length ?? 0) < pageSize}
                onClick={() => setReviewsPage((p) => p + 1)}
              >
                Próxima
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

