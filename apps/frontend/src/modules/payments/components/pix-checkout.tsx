"use client";

import { toast } from "sonner";
import { Button } from "@/shared/components/ui/button";
import type { ProviderPayload } from "@/modules/payments/payments.api";

export function PixCheckout({
  providerPayload,
  enableMockPayments,
  onSimulatePaid,
}: {
  providerPayload: ProviderPayload;
  enableMockPayments: boolean;
  onSimulatePaid: () => void;
}) {
  return (
    <div className="space-y-2">
      {providerPayload.pixQrCodeBase64 ? (
        <div className="flex justify-center rounded-lg border bg-background p-4">
          <img
            alt="QR Code PIX"
            className="h-48 w-48"
            src={`data:image/png;base64,${providerPayload.pixQrCodeBase64}`}
          />
        </div>
      ) : null}
      <div className="font-medium text-foreground">Copia e cola</div>
      <pre className="overflow-x-auto rounded-md border bg-background p-3 text-xs">
        {providerPayload.pixCopyPaste ?? "—"}
      </pre>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={async () => {
            if (!providerPayload.pixCopyPaste) return;
            try {
              await navigator.clipboard.writeText(providerPayload.pixCopyPaste);
              toast.success("Código PIX copiado");
            } catch {
              toast.error("Não foi possível copiar");
            }
          }}
        >
          Copiar código PIX
        </Button>
        {enableMockPayments && (
          <Button type="button" variant="outline" onClick={onSimulatePaid}>
            Simular pago (dev)
          </Button>
        )}
      </div>
    </div>
  );
}
