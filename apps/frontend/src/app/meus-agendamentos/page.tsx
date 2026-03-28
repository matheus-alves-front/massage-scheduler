import type { Metadata } from "next";
import { Suspense } from "react";
import { ClientPortalPageClient } from "./page.client";

export const metadata: Metadata = {
  title: "Meus agendamentos | Clínica Massoterapeuta",
  description: "Acesse seus agendamentos via magic link.",
};

export default function ClientPortalPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Carregando...</div>}>
      <ClientPortalPageClient />
    </Suspense>
  );
}

