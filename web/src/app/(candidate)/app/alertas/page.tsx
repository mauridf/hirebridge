"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bell, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  listJobAlerts,
  listRecommendedJobs,
  listSavedJobs,
  createJobAlert,
  toggleJobAlert,
  deleteJobAlert,
  type JobAlertItem,
} from "@/lib/candidate-api";

const OPPORTUNITY_TABS = [
  { href: "/app/recomendadas", label: "Recomendadas" },
  { href: "/app/vagas-salvas", label: "Vagas salvas" },
  { href: "/app/matches", label: "Meus matches" },
  { href: "/app/alertas", label: "Alertas de vagas" },
];

export default function AlertasPage() {
  const [items, setItems] = React.useState<JobAlertItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [name, setName] = React.useState("");
  const [frequency, setFrequency] = React.useState<"instant" | "daily" | "weekly">("daily");
  const [keywords, setKeywords] = React.useState("");
  const [counts, setCounts] = React.useState({ recommended: 0, saved: 0, alerts: 0 });

  async function load() {
    try {
      const list = await listJobAlerts();
      setItems(list);
      setCounts((prev) => ({ ...prev, alerts: list.length }));
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [list, recommended, saved] = await Promise.all([
          listJobAlerts(),
          listRecommendedJobs().catch(() => []),
          listSavedJobs().catch(() => []),
        ]);
        if (!cancelled) {
          setItems(list);
          setCounts({
            recommended: recommended.length,
            saved: saved.length,
            alerts: list.length,
          });
        }
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { toast.error("Informe um nome para o alerta."); return; }
    setSaving(true);
    try {
      await createJobAlert({
        name,
        filters: { q: keywords || undefined },
        frequency,
      });
      setName(""); setKeywords(""); setFrequency("daily");
      await load();
      toast.success("Alerta criado.");
    } catch {
      toast.error("Não foi possível criar o alerta.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(alert: JobAlertItem) {
    try {
      await toggleJobAlert(alert.id, !alert.isActive);
      await load();
    } catch {
      toast.error("Não foi possível atualizar o alerta.");
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteJobAlert(id);
      await load();
      toast.success("Alerta removido.");
    } catch {
      toast.error("Não foi possível remover.");
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <nav aria-label="Seções de vagas" className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3">
        {OPPORTUNITY_TABS.map((t) => {
          const active = t.href === "/app/alertas";
          const count =
            t.href === "/app/recomendadas"
              ? counts.recommended
              : t.href === "/app/vagas-salvas"
                ? counts.saved
                : t.href === "/app/alertas"
                  ? counts.alerts
                  : null;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`rounded px-3.5 py-1.5 font-label text-label-md ${
                active
                  ? "bg-light-primary-container text-light-on-primary-container"
                  : "text-light-on-surface-variant hover:bg-light-surface"
              }`}
            >
              {t.label}
              {count !== null && count > 0 && (
                <span className="ml-1.5 rounded-full bg-light-surface-container px-1.5 py-0.5 font-label text-label-sm tabular-nums text-light-on-surface-variant">
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div>
          <h2 className="font-headline text-headline-sm text-navy-900">Alertas de vagas</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">Receba um e-mail quando surgirem vagas compatíveis com os filtros que você escolher.</p>
        </div>

        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-4 md:grid-cols-12">
          <div className="flex flex-col gap-1 md:col-span-4">
            <Label htmlFor="alert-name" className="font-label text-label-sm">Nome do alerta</Label>
            <Input id="alert-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Backend .NET remoto" />
          </div>
          <div className="flex flex-col gap-1 md:col-span-4">
            <Label htmlFor="alert-keywords" className="font-label text-label-sm">Palavras-chave</Label>
            <Input id="alert-keywords" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="Ex.: .NET, C#, remoto" />
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <Label htmlFor="alert-freq" className="font-label text-label-sm">Frequência</Label>
            <select id="alert-freq" value={frequency} onChange={(e) => setFrequency(e.target.value as "instant" | "daily" | "weekly")} className="rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md focus:border-bridge-500 focus:outline-none">
              <option value="instant">Imediato</option>
              <option value="daily">Diário</option>
              <option value="weekly">Semanal</option>
            </select>
          </div>
          <div className="flex items-end md:col-span-2">
            <Button type="submit" disabled={saving} className="w-full">
              <Plus className="h-4 w-4" /> Criar
            </Button>
          </div>
        </form>
      </section>

      {loading && <p className="font-body text-body-sm text-light-on-surface-variant">Carregando alertas...</p>}

      {!loading && items.length === 0 && (
        <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <p className="font-body text-body-md text-light-on-surface-variant">Nenhum alerta criado ainda.</p>
        </section>
      )}

      {!loading && items.length > 0 && (
        <section className="flex flex-col gap-3">
          {items.map((alert) => (
            <article key={alert.id} className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-light-primary-container text-light-on-primary-container">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <h3 className="font-title text-title-md text-navy-900">{alert.name}</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {alert.frequency === "instant" ? "Imediato" : alert.frequency === "daily" ? "Diário" : "Semanal"}
                    {alert.lastSentAt ? ` · Último envio em ${new Date(alert.lastSentAt).toLocaleDateString("pt-BR")}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleToggle(alert)}
                  className={`rounded-full px-3 py-1 font-label text-label-sm ${
                    alert.isActive ? "bg-success-bg text-light-on-surface" : "bg-light-surface-container text-light-on-surface-variant"
                  }`}
                >
                  {alert.isActive ? "Ativo" : "Inativo"}
                </button>
                <Button type="button" variant="ghost" size="icon-sm" onClick={() => handleDelete(alert.id)} aria-label="Remover alerta">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}