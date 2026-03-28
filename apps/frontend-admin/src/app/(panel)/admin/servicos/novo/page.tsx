"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { createAdminService } from "@/modules/services/admin-services.api";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";

export default function AdminServiceCreatePage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    baseDurationMinutes: "60",
  });

  const mutation = useMutation({
    mutationFn: () =>
      createAdminService({
        name: form.name,
        slug: form.slug || undefined,
        description: form.description || undefined,
        baseDurationMinutes: form.baseDurationMinutes ? Number(form.baseDurationMinutes) : undefined,
      }),
    onSuccess: (s) => {
      toast.success("Serviço criado");
      router.replace(`/admin/servicos/${encodeURIComponent(s.id)}`);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Não foi possível criar"),
  });

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Novo serviço</h1>
        <p className="text-sm text-muted-foreground">Crie um item no catálogo global.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Dados</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <Input placeholder="Nome" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <Input placeholder="Slug (opcional)" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} />
          <Input
            className="md:col-span-2"
            placeholder="Descrição (opcional)"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
          <Input
            placeholder="Duração base (min)"
            value={form.baseDurationMinutes}
            onChange={(e) => setForm((f) => ({ ...f, baseDurationMinutes: e.target.value }))}
          />

          <div className="flex gap-2 md:col-span-2">
            <Button type="button" onClick={() => mutation.mutate()} disabled={!form.name || mutation.isPending}>
              Criar
            </Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Voltar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

