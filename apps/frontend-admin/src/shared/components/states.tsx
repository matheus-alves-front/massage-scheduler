"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";

export function LoadingState({ title = "Carregando..." }: { title?: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        Aguarde um instante.
      </CardContent>
    </Card>
  );
}

export function EmptyState({
  title = "Nada por aqui",
  description = "Não encontramos resultados para exibir.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        {description}
      </CardContent>
    </Card>
  );
}

export function ErrorState({
  title = "Algo deu errado",
  description = "Tente novamente em instantes.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        {description}
      </CardContent>
    </Card>
  );
}

