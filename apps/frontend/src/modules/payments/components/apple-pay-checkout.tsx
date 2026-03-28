"use client";

import { Button } from "@/shared/components/ui/button";

export function ApplePayCheckout({
  enableMockPayments,
  onSimulatePaid,
}: {
  enableMockPayments: boolean;
  onSimulatePaid: () => void;
}) {
  return (
    <div className="space-y-2">
      <div className="font-medium text-foreground">Apple Pay</div>
      <p className="text-sm text-muted-foreground">
        Aparece apenas quando o provider e o ambiente suportarem. No MVP, fica preparado para integração.
      </p>
      {enableMockPayments && (
        <Button type="button" variant="outline" onClick={onSimulatePaid}>
          Simular pago (dev)
        </Button>
      )}
    </div>
  );
}

