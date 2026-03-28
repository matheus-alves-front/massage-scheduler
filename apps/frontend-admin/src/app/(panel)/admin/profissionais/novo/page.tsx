"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { createAdminProfessional } from "@/modules/professionals/admin-professionals.api";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";

export default function AdminProfessionalCreatePage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    slug: "",
    bio: "",
    avatarUrl: "",
    tags: "",
    whatsappPhone: "",
    whatsappUrl: "",
    instagramUrl: "",
    userId: "",
  });

  const mutation = useMutation({
    mutationFn: () =>
      createAdminProfessional({
        name: form.name,
        slug: form.slug || undefined,
        bio: form.bio || undefined,
        avatarUrl: form.avatarUrl || undefined,
        tags: form.tags ? form.tags.split(",").map((s) => s.trim()).filter(Boolean) : undefined,
        whatsappPhone: form.whatsappPhone || undefined,
        whatsappUrl: form.whatsappUrl || undefined,
        instagramUrl: form.instagramUrl || undefined,
        userId: form.userId || undefined,
      }),
    onSuccess: (p) => {
      toast.success("Profissional criado");
      router.replace(`/admin/profissionais/${encodeURIComponent(p.id)}`);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Não foi possível criar"),
  });

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Novo profissional</h1>
        <p className="text-sm text-muted-foreground">Crie um perfil público.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Dados</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <Input placeholder="Nome" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <Input placeholder="Slug (opcional)" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} />
          <Input placeholder="Bio (opcional)" value={form.bio} onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))} />
          <Input placeholder="Avatar URL (opcional)" value={form.avatarUrl} onChange={(e) => setForm((f) => ({ ...f, avatarUrl: e.target.value }))} />
          <Input placeholder="Tags (separadas por vírgula)" value={form.tags} onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))} />
          <Input placeholder="WhatsApp phone" value={form.whatsappPhone} onChange={(e) => setForm((f) => ({ ...f, whatsappPhone: e.target.value }))} />
          <Input placeholder="WhatsApp URL (opcional)" value={form.whatsappUrl} onChange={(e) => setForm((f) => ({ ...f, whatsappUrl: e.target.value }))} />
          <Input placeholder="Instagram URL (opcional)" value={form.instagramUrl} onChange={(e) => setForm((f) => ({ ...f, instagramUrl: e.target.value }))} />
          <Input placeholder="UserId (opcional)" value={form.userId} onChange={(e) => setForm((f) => ({ ...f, userId: e.target.value }))} />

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

