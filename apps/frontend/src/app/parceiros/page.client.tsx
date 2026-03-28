"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { track } from "@/shared/lib/analytics";

const schema = z.object({
  token: z.string().min(1, "Token é obrigatório"),
  name: z.string().min(2, "Nome é obrigatório"),
  phone: z.string().min(8, "Telefone é obrigatório"),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  notes: z.string().optional(),
});

export function PartnersPageClient() {
  const search = useSearchParams();
  const token = search.get("token") ?? "";

  const [form, setForm] = useState({
    token,
    name: "",
    phone: "",
    email: "",
    notes: "",
  });

  const parsed = useMemo(() => schema.safeParse(form), [form]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copiado");
      track("cta_click", { cta: "partners_copy_link" });
    } catch {
      toast.error("Não foi possível copiar o link");
    }
  };

  const submit = () => {
    const res = schema.safeParse(form);
    if (!res.success) {
      toast.error(res.error.issues[0]?.message ?? "Verifique os campos");
      return;
    }
    toast.success("Recebemos seu interesse! Em breve entraremos em contato.");
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Quero ser massoterapeuta</h1>
        <p className="text-sm text-muted-foreground">
          Preencha seus dados. O token é usado para campanhas/parcerias.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Formulário</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Token</label>
              <Input
                value={form.token}
                onChange={(e) => setForm((f) => ({ ...f, token: e.target.value }))}
                placeholder="token"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Nome</label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Seu nome"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Telefone</label>
              <Input
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+55..."
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Email (opcional)</label>
              <Input
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="voce@exemplo.com"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Observações</label>
            <textarea
              className="min-h-24 w-full rounded-md border bg-background px-3 py-2 text-sm"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Conte um pouco sobre sua experiência"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={submit} disabled={!parsed.success}>
              Enviar
            </Button>
            <Button type="button" variant="outline" onClick={copyLink}>
              Copiar link
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

