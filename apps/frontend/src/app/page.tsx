"use client";

import Link from "next/link";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { track } from "@/shared/lib/analytics";

export default function HomePage() {
  return (
    <div className="space-y-12">
      <section className="grid gap-8 rounded-2xl border bg-card p-8 md:grid-cols-2">
        <div className="space-y-4">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Massagem profissional com agendamento em minutos
          </h1>
          <p className="text-muted-foreground">
            Escolha o profissional, o serviço e um horário disponível real — sem
            overbooking.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link
                href="/agendar"
                onClick={() => track("cta_click", { cta: "home_primary" })}
              >
                Agendar agora
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/profissionais">Ver profissionais</Link>
            </Button>
          </div>
        </div>
        <div className="grid gap-3">
          <Card>
            <CardHeader>
              <CardTitle>Disponibilidade real</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              O sistema calcula slots com regras, exceções, bloqueios e buffer.
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Preço por profissional</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Cada profissional define preço e duração do serviço.
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Pagamento simples</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              PIX e cartão no MVP (Apple Pay quando suportado).
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-xl font-semibold tracking-tight">Prova social</h2>
          <Link href="/profissionais" className="text-sm text-muted-foreground hover:text-foreground">
            Ver avaliações →
          </Link>
        </div>
        <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          Ainda não temos avaliações públicas suficientes — mas você já pode agendar.
        </div>
      </section>

      <section className="rounded-2xl border bg-card p-8">
        <div className="flex flex-col items-start gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-semibold">Quer ser massoterapeuta?</h3>
            <p className="text-sm text-muted-foreground">
              Acesse o formulário de parceiros com token.
            </p>
          </div>
          <Button asChild variant="secondary">
            <Link
              href="/parceiros?token=demo"
              onClick={() => track("cta_click", { cta: "partners" })}
            >
              Quero ser massoterapeuta
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
