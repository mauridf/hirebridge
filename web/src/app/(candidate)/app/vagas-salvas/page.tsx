"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { BookmarkX } from "lucide-react";
import { Label } from "@/components/ui/label";
import {
  listSavedJobs,
  unsaveJob,
  formatSalaryCents,
  type SavedJobItem,
} from "@/lib/candidate-api";

const OPPORTUNITY_TABS = [
  { href: "/app/recomendadas", label: "Recomendadas" },
  { href: "/app/vagas-salvas", label: "Vagas salvas" },
  { href: "/app/matches", label: "Meus matches" },
  { href: "/app/alertas", label: "Alertas de vagas" },
];

function daysUntil(date?: string): number | null {
  if (!date) return null;
  const diff = new Date(date).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default function VagasSalvasPage() {
  const [items, setItems] = React.useState<SavedJobItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [sort, setSort] = React.useState("match");

  const sorted = React.useMemo(() => {
    const copy = [...items];
      if (sort === "match") copy.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
      else if (sort === "expires") copy.sort((a, b) => new Date(a.expiresAt ?? "9999").getTime() - new Date(b.expiresAt ?? "9999").getTime());
      else copy.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
      return copy;
  }, [items, sort]);

  async function load() {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await listSavedJobs();
      setItems(list);
    } catch {
      setLoadError("Não foi possível carregar as vagas salvas.");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await listSavedJobs();
        if (!cancelled) {
          setItems(list);
          setLoadError(null);
        }
      } catch {
        if (!cancelled) setLoadError("Não foi possível carregar as vagas salvas.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleRemove(jobId: string) {
    try {
      await unsaveJob(jobId);
      await load();
      toast.success("Vaga removida dos salvos.");
    } catch {
      toast.error("Não foi possível remover.");
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <nav aria-label="Seções de vagas" className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3">
        {OPPORTUNITY_TABS.map((t) => {
          const active = t.href === "/app/vagas-salvas";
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
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center justify-between gap-4">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Você salvou {items.length} vaga{items.length === 1 ? "" : "s"} para revisar ou se candidatar depois.
        </p>
        <div className="flex items-center gap-2">
          <Label htmlFor="ordenar-salvas" className="font-label text-label-md text-light-on-surface-variant">Ordenar por:</Label>
          <select id="ordenar-salvas" value={sort} onChange={(e) => setSort(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3 py-1.5 font-body text-body-md focus:border-bridge-500 focus:outline-none">
            <option value="match">Maior compatibilidade (Match)</option>
            <option value="expires">Encerramento mais próximo</option>
            <option value="recent">Salvas recentemente</option>
          </select>
        </div>
      </div>

      {loading && <p className="font-body text-body-sm text-light-on-surface-variant">Carregando vagas salvas...</p>}

      {!loading && loadError && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger bg-light-surface p-gutter-lg">
          <p className="font-body text-body-md text-light-on-surface">{loadError}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded border border-light-outline bg-light-surface px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
          >
            Tentar novamente
          </button>
        </section>
      )}

      {!loading && !loadError && items.length === 0 && (
        <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <p className="font-body text-body-md text-light-on-surface-variant">
            Nenhuma vaga salva ainda. Explore as vagas recomendadas e salve as que te interessarem.
          </p>
        </section>
      )}

      {!loading && !loadError && items.length > 0 && (
        <section className="flex flex-col gap-gutter-md">
          {sorted.map((job) => {
            const days = daysUntil(job.expiresAt);
            const expiringSoon = days !== null && days <= 5 && days >= 0;
            return (
              <article key={job.id} className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-title text-title-lg text-navy-900">{job.title}</h2>
                    {job.matchScore !== undefined && (
                      <span className="rounded-full bg-success-bg px-2.5 py-0.5 font-label text-label-sm tabular-nums text-light-on-surface">
                        {job.matchScore}% match
                      </span>
                    )}
                    {expiringSoon && (
                      <span className="rounded-full bg-warning-bg px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">
                        Encerra em {days} dia{days === 1 ? "" : "s"}
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-md text-light-on-surface">
                    {job.companyName} · {job.city ?? "Brasil"}{job.state ? `, ${job.state}` : ""} · {job.workModel} · {job.contractType}
                  </p>
                  <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                    {formatSalaryCents(job.salaryMinCents)} – {formatSalaryCents(job.salaryMaxCents)} · Salva em {new Date(job.savedAt).toLocaleDateString("pt-BR")}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <button
                    type="button"
                    aria-label={`Remover ${job.title} dos salvos`}
                    onClick={() => handleRemove(job.jobId)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded border border-light-outline text-bridge-700 hover:bg-danger-bg hover:text-light-on-surface"
                  >
                    <BookmarkX className="h-4 w-4" />
                  </button>
                  <Link
                    href={`/vagas/${job.jobSlug ?? job.jobId ?? job.id}`}
                    className="rounded bg-bridge-700 px-4 py-2.5 font-label text-label-md text-dark-on-surface transition-colors hover:bg-navy-900"
                  >
                    Candidatar-se
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}