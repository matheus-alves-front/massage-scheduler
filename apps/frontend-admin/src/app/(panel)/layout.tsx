import { Suspense } from "react";
import { PanelLayoutClient } from "./layout.client";

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Carregando...</div>}>
      <PanelLayoutClient>{children}</PanelLayoutClient>
    </Suspense>
  );
}

