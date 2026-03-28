import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginPageClient } from "./page.client";

export const metadata: Metadata = {
  title: "Login | Painel",
  description: "Acesse o painel como Admin ou Profissional.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Carregando...</div>}>
      <LoginPageClient />
    </Suspense>
  );
}

