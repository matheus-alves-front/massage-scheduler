"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createReview } from "@/modules/reviews/reviews.api";
import { getClientBooking } from "@/modules/booking/booking.api";
import { getClientToken } from "@/modules/client-auth/client-token";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { LoadingState, ErrorState } from "@/shared/components/states";

export default function ReviewPage() {
  const params = useParams<{ bookingId: string }>();
  const router = useRouter();
  const bookingId = params.bookingId;
  const token = useMemo(() => getClientToken(), []);

  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState("");

  const bookingQuery = useQuery({
    queryKey: ["clientBookingForReview", bookingId],
    queryFn: () => getClientBooking(token ?? "", bookingId),
    enabled: !!token,
  });

  const mutation = useMutation({
    mutationFn: () => createReview({ token: token ?? "", bookingId, rating, comment: comment || undefined }),
    onSuccess: () => {
      toast.success("Avaliação enviada. Obrigado!");
      router.push("/meus-agendamentos");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Não foi possível enviar"),
  });

  if (!token) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Avaliar atendimento</h1>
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

  if (bookingQuery.isLoading) return <LoadingState title="Carregando..." />;
  if (bookingQuery.isError) return <ErrorState title="Não foi possível carregar o agendamento" />;

  const b = bookingQuery.data as any;
  if (b.status !== "COMPLETED") {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Avaliar atendimento</h1>
        <p className="text-sm text-muted-foreground">
          Este agendamento ainda não está concluído.
        </p>
        <Button asChild variant="outline">
          <Link href="/meus-agendamentos">Voltar</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Avaliar atendimento</h1>
        <p className="text-sm text-muted-foreground">
          Serviço: {b.service?.name ?? "—"} • Profissional: {b.professional?.name ?? "—"}
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Sua avaliação</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="text-sm text-muted-foreground">Nota</div>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <Button
                  key={n}
                  type="button"
                  variant={rating === n ? "default" : "outline"}
                  onClick={() => setRating(n)}
                >
                  {n}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-sm text-muted-foreground">Comentário (opcional)</label>
            <Input value={comment} onChange={(e) => setComment(e.target.value)} />
          </div>

          <div className="flex gap-2">
            <Button type="button" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
              Enviar
            </Button>
            <Button asChild variant="outline">
              <Link href="/meus-agendamentos">Cancelar</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

