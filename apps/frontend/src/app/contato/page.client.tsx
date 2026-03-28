"use client";

import { env } from "@/shared/lib/env";
import { track } from "@/shared/lib/analytics";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";

function waUrl() {
  const digits = (env.whatsappNumber ?? "").replace(/[^\d]/g, "");
  if (!digits) return "";
  return `https://wa.me/${digits}`;
}

export function ContactPageClient() {
  const whatsapp = waUrl();

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Contato</h1>
        <p className="text-sm text-muted-foreground">
          Fale com a gente para dúvidas, reagendamentos e parcerias.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>WhatsApp</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>{env.whatsappNumber ? env.whatsappNumber : "Configure em NEXT_PUBLIC_WHATSAPP_NUMBER"}</p>
            {whatsapp && (
              <Button asChild>
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => track("contact_click", { channel: "whatsapp" })}
                >
                  Abrir WhatsApp
                </a>
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Instagram</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>{env.instagramUrl ? env.instagramUrl : "Configure em NEXT_PUBLIC_INSTAGRAM_URL"}</p>
            {env.instagramUrl && (
              <Button asChild variant="outline">
                <a
                  href={env.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => track("contact_click", { channel: "instagram" })}
                >
                  Abrir Instagram
                </a>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

