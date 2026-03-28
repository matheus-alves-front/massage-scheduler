import Link from "next/link";
import { Button } from "@/shared/components/ui/button";

export const metadata = {
  title: "Sobre | Clínica Massoterapeuta",
  description: "Conheça nossa clínica e como funciona o agendamento.",
};

export default function AboutPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Sobre</h1>
        <p className="text-sm text-muted-foreground">
          Um MVP focado em experiência simples: encontrar, agendar e pagar.
        </p>
      </header>

      <section className="space-y-2 text-sm text-muted-foreground">
        <p>
          Nosso objetivo é facilitar o agendamento com disponibilidade real, evitando
          conflitos e overbooking.
        </p>
        <p>
          Você escolhe o profissional, o serviço e um horário disponível — e acompanha
          tudo pela área do cliente.
        </p>
      </section>

      <Button asChild>
        <Link href="/agendar">Agendar agora</Link>
      </Button>
    </div>
  );
}
