"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { logout } from "@/modules/auth/auth.api";
import { useSession } from "@/modules/auth/use-session";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { LoadingState } from "@/shared/components/states";

const nav = {
  admin: [
    { href: "/admin/servicos", label: "Serviços" },
    { href: "/admin/profissionais", label: "Profissionais" },
    { href: "/admin/auditoria", label: "Auditoria" },
  ],
  professional: [
    { href: "/profissional/agenda", label: "Agenda" },
    { href: "/profissional/disponibilidade", label: "Disponibilidade" },
    { href: "/profissional/servicos", label: "Serviços" },
  ],
};

export function PanelLayoutClient({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const session = useSession();

  useEffect(() => {
    if (session.isLoading) return;
    if (!session.data) router.push("/login");
  }, [router, session.data, session.isLoading]);

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      toast.success("Logout realizado");
      router.push("/login");
    },
    onError: () => toast.error("Não foi possível fazer logout"),
  });

  if (session.isLoading) return <LoadingState title="Carregando sessão..." />;

  const user = session.data;
  if (!user) return <LoadingState title="Redirecionando..." />;

  const links = user.role === "ADMIN" ? nav.admin : nav.professional;

  return (
    <div className="grid gap-6 md:grid-cols-[220px_1fr]">
      <aside className="rounded-xl border bg-card p-3">
        <div className="space-y-1 border-b pb-3">
          <div className="text-sm font-medium">{user.name || "Usuário"}</div>
          <div className="text-xs text-muted-foreground">{user.role}</div>
        </div>

        <nav className="mt-3 space-y-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "block rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-accent/20 hover:text-foreground",
                pathname === l.href && "bg-accent/20 text-foreground",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="mt-4 space-y-2 border-t pt-3">
          <Button asChild variant="outline" className="w-full">
            <Link href="/">Home</Link>
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="w-full"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
          >
            Sair
          </Button>
        </div>
      </aside>
      <div>{children}</div>
    </div>
  );
}
