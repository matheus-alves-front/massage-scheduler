import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingWizardPageClient } from "./page.client";

export const metadata: Metadata = {
  title: "Agendar | Clínica Massoterapeuta",
  description: "Inicie seu agendamento escolhendo profissional, serviço e horário.",
};

export default function BookingWizardPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Carregando...</div>}>
      <BookingWizardPageClient />
    </Suspense>
  );
}
