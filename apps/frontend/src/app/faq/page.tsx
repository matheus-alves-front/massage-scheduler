import { Accordion } from "@/shared/components/ui/accordion";

export const metadata = {
  title: "FAQ | Clínica Massoterapeuta",
  description: "Dúvidas frequentes sobre agendamento, pagamento e políticas.",
};

export default function FaqPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">FAQ</h1>
        <p className="text-sm text-muted-foreground">
          As perguntas mais comuns sobre o agendamento.
        </p>
      </header>

      <Accordion
        items={[
          {
            title: "Como escolho um horário?",
            content: "Na rota /agendar, selecione profissional, serviço e data. O sistema mostra apenas horários disponíveis.",
          },
          {
            title: "Como funciona o pagamento?",
            content: "Após confirmar os dados, você escolhe o método (PIX, cartão ou Apple Pay quando disponível) e acompanha o status.",
          },
          {
            title: "Posso cancelar ou reagendar?",
            content: "Sim, respeitando as regras do MVP (janela de antecedência). Veja detalhes em /politicas.",
          },
        ]}
      />
    </div>
  );
}

