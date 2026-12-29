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

const FREQUENCY_LABELS: Record<string, string> = {
  instant: "Imediato",
  daily: "Diário",
  weekly: "Semanal",
};

const WORK_MODEL_LABELS: Record<string, string> = {
  remote: "Remoto",
  hybrid: "Híbrido",
  onsite: "Presencial",
};

function frequencyLabel(frequency: string): string {
  return FREQUENCY_LABELS[frequency] ?? frequency;
}

function asString(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number") return String(value);
  return null;
}

function describeFilters(filters: Record<string, unknown> | undefined | null): string[] {
  if (!filters || typeof filters !== "object") return [];
  const summary: string[] = [];

  const q = asString(filters.q) ?? asString(filters.keywords) ?? asString(filters.query);
  if (q) summary.push(`Palavras-chave: ${q}`);

  const workModel = asString(filters.workModel) ?? asString(filters.modality);
  if (workModel) summary.push(`Modelo: ${WORK_MODEL_LABELS[workModel] ?? workModel}`);

  const city = asString(filters.city) ?? asString(filters.location);
  if (city) summary.push(`Local: ${city}`);

  const contract = asString(filters.contractType) ?? asString(filters.contract);
  if (contract) summary.push(`Contrato: ${contract.toUpperCase()}`);

  const seniority = asString(filters.seniority);
  if (seniority) summary.push(`Senioridade: ${seniority}`);

  return summary;
}

export default function AlertasPage() {
  const [items, setItems] = React.useState<JobAlertItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [frequency, setFrequency] = React.useState<"instant" | "daily" | "weekly">("daily");
  const [keywords, setKeywords] = React.useState("");
  const [workModel, setWorkModel] = React.useState("");
  const [counts, setCounts] = React.useState({ recommended: 0, saved: 0, alerts: 0 });

  async function load() {
    try {
      const list = await listJobAlerts();
      setItems(list);
      setLoadError(null);
      setCounts((prev) => ({ ...prev, alerts: list.length }));
    } catch {
      setLoadError("Não foi possível carregar seus alertas.");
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
          setLoadError(null);
        }
      } catch {
        if (!cancelled) {
          setItems([]);
          setLoadError("Não foi possível carregar seus alertas.");
        }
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
    if (!name.trim()) {
      toast.error("Informe um nome para o alerta.");
      return;
    }
    setSaving(true);
    try {
      const filters: Record<string, unknown> = {};
      if (keywords.trim()) filters.q = keywords.trim();
      if (workModel) filters.workModel = workModel;
      await createJobAlert({
        name: name.trim(),
        filters,
        frequency,
      });
      setName("");
      setKeywords("");
      setWorkModel("");
      setFrequency("daily");
      await load();
      toast.success("Alerta criado.");
    } catch {
      toast.error("Não foi possível criar o alerta.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(alert: JobAlertItem) {
    setBusyId(alert.id);
    try {
      await toggleJobAlert(alert.id, !alert.isActive);
      await load();
      toast.success(alert.isActive ? "Alerta pausado." : "Alerta reativado.");
    } catch {
      toast.error("Não foi possível atualizar o alerta.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      await deleteJobAlert(id);
      await load();
      toast.success("Alerta removido.");
    } catch {
      toast.error("Não foi possível remover.");
    } finally {
      setBusyId(null);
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
          <p className="font-body text-body-md text-light-on-surface-variant">
            Receba um e-mail quando surgirem vagas compatíveis com os filtros que você escolher.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          aria-label="Criar alerta de vagas"
          className="grid grid-cols-1 gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-4 md:grid-cols-12"
        >
          <div className="flex flex-col gap-1 md:col-span-4">
            <Label htmlFor="alert-name" className="font-label text-label-sm">
              Nome do alerta *
            </Label>
            <Input
              id="alert-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Backend .NET remoto"
            />
          </div>
          <div className="flex flex-col gap-1 md:col-span-3">
            <Label htmlFor="alert-keywords" className="font-label text-label-sm">
              Palavras-chave
            </Label>
            <Input
              id="alert-keywords"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="Ex.: .NET, C#"
            />
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <Label htmlFor="alert-model" className="font-label text-label-sm">
              Modelo de trabalho
            </Label>
            <select
              id="alert-model"
              value={workModel}
              onChange={(e) => setWorkModel(e.target.value)}
              className="rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md focus:border-bridge-500 focus:outline-none"
            >
              <option value="">Qualquer</option>
              <option value="remote">Remoto</option>
              <option value="hybrid">Híbrido</option>
              <option value="onsite">Presencial</option>
            </select>
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <Label htmlFor="alert-freq" className="font-label text-label-sm">
              Frequência
            </Label>
            <select
              id="alert-freq"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as "instant" | "daily" | "weekly")}
              className="rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md focus:border-bridge-500 focus:outline-none"
            >
              <option value="instant">Imediato</option>
              <option value="daily">Diário</option>
              <option value="weekly">Semanal</option>
            </select>
          </div>
          <div className="flex items-end md:col-span-1">
            <Button type="submit" disabled={saving} className="w-full" aria-label="Criar alerta">
              <Plus className="h-4 w-4" />
              <span className="md:sr-only">Criar</span>
            </Button>
          </div>
        </form>
      </section>

      {loading && <p className="font-body text-body-sm text-light-on-surface-variant">Carregando alertas...</p>}

      {!loading && loadError && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger bg-light-surface p-gutter-lg">
          <p className="font-body text-body-md text-light-on-surface">{loadError}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
            Tentar novamente
          </Button>
        </section>
      )}

      {!loading && !loadError && items.length === 0 && (
        <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <p className="font-body text-body-md text-light-on-surface-variant">
            Nenhum alerta criado ainda. Crie um alerta acima para receber vagas por e-mail.
          </p>
        </section>
      )}

      {!loading && !loadError && items.length > 0 && (
        <section className="flex flex-col gap-3">
          {items.map((alert) => {
            const summary = describeFilters(alert.filters);
            const busy = busyId === alert.id;
            return (
              <article
                key={alert.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-5"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-light-primary-container text-light-on-primary-container">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-title text-title-md text-navy-900">{alert.name}</h3>
                      <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">
                        {frequencyLabel(alert.frequency)}
                      </span>
                    </div>
                    {summary.length > 0 ? (
                      <p className="font-body text-body-sm text-light-on-surface">{summary.join(" · ")}</p>
                    ) : (
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Sem filtros específicos — recebe todas as novas vagas compatíveis.
                      </p>
                    )}
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {alert.lastSentAt
                        ? `Último envio em ${new Date(alert.lastSentAt).toLocaleDateString("pt-BR")}`
                        : "Nenhum envio realizado ainda"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    href="/vagas"
                    className="rounded border border-light-outline px-3 py-1.5 font-label text-label-sm text-bridge-700 hover:bg-light-surface-container"
                  >
                    Ver vagas
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleToggle(alert)}
                    disabled={busy}
                    aria-pressed={alert.isActive}
                    aria-label={alert.isActive ? `Pausar alerta ${alert.name}` : `Ativar alerta ${alert.name}`}
                    className={`rounded-full px-3 py-1 font-label text-label-sm disabled:opacity-60 ${
                      alert.isActive
                        ? "bg-success-bg text-light-on-surface"
                        : "bg-light-surface-container text-light-on-surface-variant"
                    }`}
                  >
                    {alert.isActive ? "Ativo" : "Inativo"}
                  </button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => handleDelete(alert.id)}
                    disabled={busy}
                    aria-label={`Remover alerta ${alert.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
