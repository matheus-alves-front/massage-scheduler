import type { Metadata } from "next";
import { Suspense } from "react";
import { PartnersPageClient } from "./page.client";

export const metadata: Metadata = {
  title: "Parceiros | Clínica Massoterapeuta",
  description: "Formulário para massoterapeutas e parcerias.",
};

export default function PartnersPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Carregando...</div>}>
      <PartnersPageClient />
    </Suspense>
  );
}
