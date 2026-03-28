import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfessionalsPageClient } from "./page.client";

export const metadata: Metadata = {
  title: "Profissionais | Clínica Massoterapeuta",
  description: "Catálogo de profissionais com serviços e avaliações.",
};

export default function ProfessionalsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Carregando...</div>}>
      <ProfessionalsPageClient />
    </Suspense>
  );
}
