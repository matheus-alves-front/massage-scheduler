"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { login, me as meApi } from "@/modules/auth/auth.api";
import { useSession } from "@/modules/auth/use-session";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";

export function LoginPageClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (session.isLoading) return;
    if (!session.data) return;
    router.replace(session.data.role === "ADMIN" ? "/admin/profissionais" : "/profissional/agenda");
  }, [router, session.data, session.isLoading]);

  const mutation = useMutation({
    mutationFn: () => login({ email, password }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      const me = await meApi();
      toast.success("Login realizado");
      if (me && typeof me === "object" && "role" in me) {
        router.replace(me.role === "ADMIN" ? "/admin/profissionais" : "/profissional/agenda");
        return;
      }
      router.replace("/");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Falha no login"),
  });

  return (
    <div className="mx-auto max-w-md space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Login</h1>
        <p className="text-sm text-muted-foreground">
          Use seu email e senha (ADMIN ou PROFESSIONAL).
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Acessar</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email" type="email" />
          <Input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="senha" type="password" />
          <Button type="button" onClick={() => mutation.mutate()} disabled={!email || !password || mutation.isPending}>
            Entrar
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
