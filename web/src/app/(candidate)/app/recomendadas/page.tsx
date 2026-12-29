"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  listRecommendedJobs,
  saveJob,
  formatSalaryCents,
  type RecommendedJobItem,
} from "@/lib/candidate-api";

const OPPORTUNITY_TABS = [
  { href: "/app/recomendadas", label: "Recomendadas" },
  { href: "/app/vagas-salvas", label: "Vagas salvas" },
  { href: "/app/matches", label: "Meus matches" },
  { href: "/app/alertas", label: "Alertas de vagas" },
];

export default function RecomendadasPage() {
  const [items, setItems] = React.useState<RecommendedJobItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [minScore, setMinScore] = React.useState(75);
  const [workModel, setWorkModel] = React.useState("");
  const [savedIds, setSavedIds] = React.useState<Set<string>>(new Set());
  const [savingIds, setSavingIds] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await listRecommendedJobs();
        if (!cancelled) {
          setItems(list);
          setError(null);
        }
      } catch {
        if (!cancelled) {
          setItems([]);
          setError("Não foi possível carregar as vagas recomendadas.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSave(job: RecommendedJobItem) {
    if (savedIds.has(job.id) || savingIds.has(job.id)) return;
    setSavingIds((prev) => new Set(prev).add(job.id));
    try {
      await saveJob(job.id);
      setSavedIds((prev) => new Set(prev).add(job.id));
      toast.success("Vaga salva. Você pode revê-la em Vagas salvas.");
    } catch {
      toast.error("Não foi possível salvar a vaga.");
    } finally {
      setSavingIds((prev) => {
        const next = new Set(prev);
        next.delete(job.id);
        return next;
      });
    }
  }

  const filtered = items.filter((j) => j.matchScore >= minScore && (!workModel || j.workModel === workModel));

  return (
    <div className="flex flex-col gap-gutter-lg">
      <nav aria-label="Seções de vagas" className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3">
        {OPPORTUNITY_TABS.map((t) => {
          const active = t.href === "/app/recomendadas";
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

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-light-outline-variant bg-light-surface p-4">
        <span className="font-body text-body-md text-light-on-surface-variant">
          <strong className="text-navy-900">{filtered.length} vagas</strong> compatíveis com seu perfil
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filtrar por modelo de trabalho"
            value={workModel}
            onChange={(e) => setWorkModel(e.target.value)}
            className="rounded border border-light-outline bg-light-surface px-3 py-1.5 font-body text-body-sm focus:border-bridge-500 focus:outline-none"
          >
            <option value="">Todas as modalidades</option>
            <option value="remote">Remoto</option>
            <option value="hybrid">Híbrido</option>
            <option value="onsite">Presencial</option>
          </select>
          <select
            aria-label="Compatibilidade mínima"
            value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
            className="rounded border border-light-outline bg-light-surface px-3 py-1.5 font-body text-body-sm focus:border-bridge-500 focus:outline-none"
          >
            <option value={70}>Acima de 70%</option>
            <option value={80}>Acima de 80%</option>
            <option value={90}>Acima de 90%</option>
          </select>
          <Link href="/app/alertas" className="font-label text-label-md text-bridge-700 hover:underline">
            Configurar alerta por e-mail
          </Link>
        </div>
      </section>

      {loading && <p className="font-body text-body-sm text-light-on-surface-variant">Carregando recomendações...</p>}

      {!loading && error && (
        <section className="rounded-md border border-danger bg-light-surface p-gutter-lg">
          <p className="font-body text-body-md text-light-on-surface">{error}</p>
        </section>
      )}

      {!loading && !error && filtered.length === 0 && (
        <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <p className="font-body text-body-md text-light-on-surface-variant">
            Nenhuma vaga recomendada com esses filtros. Ajuste a compatibilidade mínima ou explore todas as vagas.
          </p>
          <Link href="/vagas" className="mt-3 inline-block font-label text-label-md text-bridge-700 hover:underline">
            Explorar todas as vagas
          </Link>
        </section>
      )}

      {!loading && !error && filtered.length > 0 && (
        <section className="flex flex-col gap-4">
          {filtered.map((job) => {
            const saved = savedIds.has(job.id);
            const saving = savingIds.has(job.id);
            return (
              <article key={job.id} className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-headline text-headline-sm text-navy-900">{job.title}</h2>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 font-label text-label-sm tabular-nums ${
                          job.matchScore >= 90
                            ? "bg-success-bg text-light-on-surface"
                            : "bg-light-primary-container text-light-on-primary-container"
                        }`}
                      >
                        {job.matchScore}% compatível
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {job.companyName} · {job.workModel} · {job.contractType} · {formatSalaryCents(job.salaryMinCents)} –{" "}
                      {formatSalaryCents(job.salaryMaxCents)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSave(job)}
                      disabled={saved || saving}
                      aria-label={saved ? `${job.title} já está salva` : `Salvar ${job.title}`}
                      className={`rounded border px-3.5 py-2 font-label text-label-md transition-colors ${
                        saved
                          ? "border-success bg-success-bg text-light-on-surface"
                          : "border-light-outline text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-60"
                      }`}
                    >
                      {saved ? "Salvo" : saving ? "Salvando..." : "Salvar"}
                    </button>
                    <Link
                      href={`/vagas/${job.jobSlug ?? job.id}`}
                      className="rounded bg-light-primary px-4 py-2 font-label text-label-lg text-light-on-primary hover:bg-bridge-600"
                    >
                      Candidatar-se
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 border-t border-light-outline-variant pt-3 md:grid-cols-2">
                  {job.reasons.length > 0 && (
                    <div className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-bridge-700">Por que combina com você</span>
                      <p className="font-body text-body-sm text-light-on-surface">{job.reasons.join(" · ")}</p>
                    </div>
                  )}
                  {job.attention.length > 0 && (
                    <div className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant">Ponto de atenção</span>
                      <p className="font-body text-body-sm text-light-on-surface-variant">{job.attention.join(" · ")}</p>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
