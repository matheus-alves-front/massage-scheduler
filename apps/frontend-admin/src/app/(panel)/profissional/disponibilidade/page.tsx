"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useSession } from "@/modules/auth/use-session";
import {
  createBlock,
  createException,
  createRule,
  deleteBlock,
  deleteException,
  deleteRule,
  getMyAvailability,
  updateRule,
} from "@/modules/availability/professional-availability.api";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Modal } from "@/shared/components/ui/modal";
import { LoadingState, ErrorState, EmptyState } from "@/shared/components/states";
import { formatDateTimeBR } from "@/shared/lib/format";

const weekdayNames = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map((n) => Number(n));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return NaN;
  return h * 60 + m;
}

function overlaps(a: { start: number; end: number }, b: { start: number; end: number }) {
  return a.start < b.end && a.end > b.start;
}

export default function ProfessionalAvailabilityPage() {
  const session = useSession();
  const query = useQuery({
    queryKey: ["myAvailability"],
    queryFn: getMyAvailability,
    enabled: session.data?.role === "PROFESSIONAL",
  });

  const [ruleModal, setRuleModal] = useState(false);
  const [exceptionModal, setExceptionModal] = useState(false);
  const [blockModal, setBlockModal] = useState(false);

  const [newRule, setNewRule] = useState({ weekday: 1, startTime: "09:00", endTime: "18:00", isActive: true });
  const [newException, setNewException] = useState<{ date: string; type: "FULL_DAY_OFF" | "PARTIAL_BLOCK"; startTime?: string; endTime?: string }>({
    date: "",
    type: "FULL_DAY_OFF",
    startTime: "09:00",
    endTime: "18:00",
  });
  const [newBlock, setNewBlock] = useState({ startAt: "", endAt: "", reason: "" });

  const mutateAndRefresh = async () => query.refetch();

  const createRuleMutation = useMutation({
    mutationFn: async () => {
      const start = toMinutes(newRule.startTime);
      const end = toMinutes(newRule.endTime);
      if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) {
        throw new Error("Intervalo inválido");
      }
      const existing = query.data?.rules ?? [];
      const conflict = existing.some((r) => {
        if (r.weekday !== newRule.weekday) return false;
        const rs = toMinutes(r.startTime);
        const re = toMinutes(r.endTime);
        return overlaps({ start: rs, end: re }, { start, end });
      });
      if (conflict) throw new Error("Regra sobrepõe uma regra existente");
      return createRule(newRule);
    },
    onSuccess: async () => {
      toast.success("Regra criada");
      setRuleModal(false);
      await mutateAndRefresh();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erro"),
  });

  const updateRuleMutation = useMutation({
    mutationFn: (input: { id: string; startTime: string; endTime: string; isActive: boolean }) =>
      updateRule(input.id, { startTime: input.startTime, endTime: input.endTime, isActive: input.isActive }),
    onSuccess: async () => {
      toast.success("Regra atualizada");
      await mutateAndRefresh();
    },
    onError: () => toast.error("Erro ao atualizar"),
  });

  const deleteRuleMutation = useMutation({
    mutationFn: (id: string) => deleteRule(id),
    onSuccess: async () => {
      toast.success("Regra removida");
      await mutateAndRefresh();
    },
    onError: () => toast.error("Erro ao remover regra"),
  });

  const createExceptionMutation = useMutation({
    mutationFn: async () => {
      if (!newException.date) throw new Error("Data é obrigatória");
      if (newException.type === "PARTIAL_BLOCK") {
        const start = toMinutes(newException.startTime ?? "");
        const end = toMinutes(newException.endTime ?? "");
        if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) {
          throw new Error("Intervalo inválido");
        }
      }
      return createException(newException);
    },
    onSuccess: async () => {
      toast.success("Exceção criada");
      setExceptionModal(false);
      await mutateAndRefresh();
    },
    onError: () => toast.error("Erro"),
  });

  const deleteExceptionMutation = useMutation({
    mutationFn: (id: string) => deleteException(id),
    onSuccess: async () => {
      toast.success("Exceção removida");
      await mutateAndRefresh();
    },
    onError: () => toast.error("Erro"),
  });

  const createBlockMutation = useMutation({
    mutationFn: async () => {
      const startAt = new Date(newBlock.startAt);
      const endAt = new Date(newBlock.endAt);
      if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime()) || startAt >= endAt) {
        throw new Error("Data/hora inválida");
      }
      const existing = query.data?.blocks ?? [];
      const conflict = existing.some((b) => {
        const bs = new Date(b.startAt).getTime();
        const be = new Date(b.endAt).getTime();
        return startAt.getTime() < be && endAt.getTime() > bs;
      });
      if (conflict) throw new Error("Bloqueio sobrepõe um bloqueio existente");
      return createBlock({ startAt: newBlock.startAt, endAt: newBlock.endAt, reason: newBlock.reason || undefined });
    },
    onSuccess: async () => {
      toast.success("Bloqueio criado");
      setBlockModal(false);
      await mutateAndRefresh();
    },
    onError: () => toast.error("Erro"),
  });

  const deleteBlockMutation = useMutation({
    mutationFn: (id: string) => deleteBlock(id),
    onSuccess: async () => {
      toast.success("Bloqueio removido");
      await mutateAndRefresh();
    },
    onError: () => toast.error("Erro"),
  });

  if (session.isLoading) return <LoadingState title="Carregando..." />;
  if (!session.data) return <ErrorState title="Não autenticado" />;
  if (session.data.role !== "PROFESSIONAL") return <ErrorState title="Acesso restrito" description="Apenas PROFESSIONAL." />;

  if (query.isLoading) return <LoadingState title="Carregando disponibilidade..." />;
  if (query.isError) return <ErrorState title="Não foi possível carregar disponibilidade" />;

  const data = query.data!;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Disponibilidade</h1>
          <p className="text-sm text-muted-foreground">Regras semanais, exceções e bloqueios manuais.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => setRuleModal(true)}>Nova regra</Button>
          <Button type="button" variant="outline" onClick={() => setExceptionModal(true)}>Nova exceção</Button>
          <Button type="button" variant="outline" onClick={() => setBlockModal(true)}>Novo bloqueio</Button>
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Regras semanais</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {!data.rules.length ? (
            <EmptyState title="Sem regras" />
          ) : (
            data.rules.map((r) => (
              <div key={r.id} className="flex flex-col gap-2 rounded-lg border bg-background p-3 md:flex-row md:items-center md:justify-between">
                <div className="text-sm text-muted-foreground">
                  <div className="font-medium text-foreground">{weekdayNames[r.weekday] ?? r.weekday}</div>
                  <div>{r.startTime} → {r.endTime} • {r.isActive ? "ATIVA" : "INATIVA"}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => updateRuleMutation.mutate({ id: r.id, startTime: r.startTime, endTime: r.endTime, isActive: !r.isActive })}
                    disabled={updateRuleMutation.isPending}
                  >
                    {r.isActive ? "Desativar" : "Ativar"}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => {
                      if (!confirm("Remover regra?")) return;
                      deleteRuleMutation.mutate(r.id);
                    }}
                    disabled={deleteRuleMutation.isPending}
                  >
                    Remover
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Exceções</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {!data.exceptions.length ? (
            <EmptyState title="Sem exceções" />
          ) : (
            data.exceptions.map((e) => (
              <div key={e.id} className="flex flex-col gap-2 rounded-lg border bg-background p-3 md:flex-row md:items-center md:justify-between">
                <div className="text-sm text-muted-foreground">
                  <div className="font-medium text-foreground">{e.date}</div>
                  <div>{e.type}{e.startTime && e.endTime ? ` • ${e.startTime}→${e.endTime}` : ""}</div>
                </div>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    if (!confirm("Remover exceção?")) return;
                    deleteExceptionMutation.mutate(e.id);
                  }}
                  disabled={deleteExceptionMutation.isPending}
                >
                  Remover
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bloqueios manuais</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {!data.blocks.length ? (
            <EmptyState title="Sem bloqueios" />
          ) : (
            data.blocks.map((b) => (
              <div key={b.id} className="flex flex-col gap-2 rounded-lg border bg-background p-3 md:flex-row md:items-center md:justify-between">
                <div className="text-sm text-muted-foreground">
                  <div className="font-medium text-foreground">{formatDateTimeBR(b.startAt)} → {formatDateTimeBR(b.endAt)}</div>
                  <div>{b.reason ?? "—"}</div>
                </div>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    if (!confirm("Remover bloqueio?")) return;
                    deleteBlockMutation.mutate(b.id);
                  }}
                  disabled={deleteBlockMutation.isPending}
                >
                  Remover
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Modal
        open={ruleModal}
        title="Nova regra"
        onClose={() => setRuleModal(false)}
        footer={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setRuleModal(false)}>Cancelar</Button>
            <Button type="button" onClick={() => createRuleMutation.mutate()} disabled={createRuleMutation.isPending}>Criar</Button>
          </div>
        }
      >
        <div className="space-y-3">
          <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={newRule.weekday} onChange={(e) => setNewRule((r) => ({ ...r, weekday: Number(e.target.value) }))}>
            {weekdayNames.map((w, i) => (
              <option key={w} value={i}>{w}</option>
            ))}
          </select>
          <Input value={newRule.startTime} onChange={(e) => setNewRule((r) => ({ ...r, startTime: e.target.value }))} placeholder="HH:mm" />
          <Input value={newRule.endTime} onChange={(e) => setNewRule((r) => ({ ...r, endTime: e.target.value }))} placeholder="HH:mm" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={newRule.isActive} onChange={(e) => setNewRule((r) => ({ ...r, isActive: e.target.checked }))} />
            Ativa
          </label>
        </div>
      </Modal>

      <Modal
        open={exceptionModal}
        title="Nova exceção"
        onClose={() => setExceptionModal(false)}
        footer={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setExceptionModal(false)}>Cancelar</Button>
            <Button type="button" onClick={() => createExceptionMutation.mutate()} disabled={createExceptionMutation.isPending}>Criar</Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Input type="date" value={newException.date} onChange={(e) => setNewException((ex) => ({ ...ex, date: e.target.value }))} />
          <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={newException.type} onChange={(e) => setNewException((ex) => ({ ...ex, type: e.target.value as any }))}>
            <option value="FULL_DAY_OFF">FULL_DAY_OFF</option>
            <option value="PARTIAL_BLOCK">PARTIAL_BLOCK</option>
          </select>
          {newException.type === "PARTIAL_BLOCK" && (
            <div className="grid gap-2 md:grid-cols-2">
              <Input value={newException.startTime ?? ""} onChange={(e) => setNewException((ex) => ({ ...ex, startTime: e.target.value }))} placeholder="startTime" />
              <Input value={newException.endTime ?? ""} onChange={(e) => setNewException((ex) => ({ ...ex, endTime: e.target.value }))} placeholder="endTime" />
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={blockModal}
        title="Novo bloqueio"
        onClose={() => setBlockModal(false)}
        footer={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setBlockModal(false)}>Cancelar</Button>
            <Button type="button" onClick={() => createBlockMutation.mutate()} disabled={createBlockMutation.isPending}>Criar</Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Input value={newBlock.startAt} onChange={(e) => setNewBlock((b) => ({ ...b, startAt: e.target.value }))} placeholder="startAt ISO (ex.: 2025-01-01T09:00:00.000Z)" />
          <Input value={newBlock.endAt} onChange={(e) => setNewBlock((b) => ({ ...b, endAt: e.target.value }))} placeholder="endAt ISO (ex.: 2025-01-01T10:00:00.000Z)" />
          <Input value={newBlock.reason} onChange={(e) => setNewBlock((b) => ({ ...b, reason: e.target.value }))} placeholder="Motivo (opcional)" />
        </div>
      </Modal>
    </div>
  );
}
