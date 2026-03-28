"use client";

import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";

export function CardCheckout({
  enableMockPayments,
  onSimulatePaid,
}: {
  enableMockPayments: boolean;
  onSimulatePaid: () => void;
}) {
  return (
    <div className="space-y-2">
      <div className="font-medium text-foreground">Cartão</div>
      <p className="text-sm text-muted-foreground">
        Formulário preparado para integração com provider (ex.: Stripe Elements). No mock, usamos webhook para avançar o status.
      </p>
      <div className="grid gap-2 md:grid-cols-2">
        <Input placeholder="Nome no cartão" disabled />
        <Input placeholder="Número do cartão" disabled />
        <Input placeholder="Validade (MM/AA)" disabled />
        <Input placeholder="CVV" disabled />
      </div>
      {enableMockPayments && (
        <Button type="button" variant="outline" onClick={onSimulatePaid}>
          Simular pago (dev)
        </Button>
      )}
    </div>
  );
}
