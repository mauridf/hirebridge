"use client";

import * as React from "react";
import Link from "next/link";
import { Lightbulb } from "lucide-react";
import {
  listMatches,
  formatSalaryCents,
  type MatchExplainItem,
} from "@/lib/candidate-api";

const OPPORTUNITY_TABS = [
  { href: "/app/recomendadas", label: "Recomendadas" },
  { href: "/app/vagas-salvas", label: "Vagas salvas" },
  { href: "/app/matches", label: "Meus matches" },
  { href: "/app/alertas", label: "Alertas de vagas" },
];

export default function MatchesPage() {
  const [items, setItems] = React.useState<MatchExplainItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await listMatches();
      setItems(list);
    } catch {
      setItems([]);
      setLoadError("Não foi possível carregar seus matches.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <nav aria-label="Seções de vagas" className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3">
        {OPPORTUNITY_TABS.map((t) => {
          const active = t.href === "/app/matches";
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

      {loading && <p className="font-body text-body-sm text-light-on-surface-variant">Carregando matches...</p>}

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
            Nenhum match calculado ainda. Complete seu perfil e currículo para melhorar a compatibilidade.
          </p>
        </section>
      )}

      {!loading && !loadError && items.map((m) => (
        <section key={m.jobId} className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2.5">
                <h2 className="font-headline text-headline-sm text-navy-900">{m.jobTitle} · {m.companyName}</h2>
                <span className={`rounded-full px-3 py-0.5 font-label text-label-sm tabular-nums ${
                  m.score >= 90 ? "bg-success-bg text-light-on-surface" : "bg-light-primary-container text-light-on-primary-container"
                }`}>
                  {m.score}% de compatibilidade
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {m.city ?? "Brasil"}{m.state ? `, ${m.state}` : ""} · {m.workModel} · {formatSalaryCents(m.salaryMinCents)} – {formatSalaryCents(m.salaryMaxCents)} {m.contractType}
              </p>
            </div>
            <Link href={`/vagas/${m.jobSlug ?? m.jobId}`} className="rounded bg-bridge-700 px-4 py-2.5 font-label text-label-md text-dark-on-surface hover:bg-navy-900">
              Candidatar-se agora
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-light-outline-variant pt-2 md:grid-cols-4">
            <div className="flex flex-col gap-1 rounded border border-light-outline-variant bg-light-surface-container-low p-3.5">
              <span className="font-label text-label-sm text-light-on-surface-variant">Stack técnica</span>
              <span className="font-headline text-headline-sm tabular-nums text-navy-900">{m.breakdown.skills.score}%</span>
              <span className="font-body text-body-sm text-bridge-700">{m.breakdown.skills.met}/{m.breakdown.skills.total} skills</span>
            </div>
            <div className="flex flex-col gap-1 rounded border border-light-outline-variant bg-light-surface-container-low p-3.5">
              <span className="font-label text-label-sm text-light-on-surface-variant">Experiência</span>
              <span className="font-headline text-headline-sm tabular-nums text-navy-900">{m.breakdown.experience.score}%</span>
            </div>
            <div className="flex flex-col gap-1 rounded border border-light-outline-variant bg-light-surface-container-low p-3.5">
              <span className="font-label text-label-sm text-light-on-surface-variant">Modelo e salário</span>
              <span className="font-headline text-headline-sm tabular-nums text-navy-900">{Math.round((m.breakdown.location.score + m.breakdown.salary.score) / 2)}%</span>
            </div>
            <div className="flex flex-col gap-1 rounded border border-light-outline-variant bg-light-surface-container-low p-3.5">
              <span className="font-label text-label-sm text-light-on-surface-variant">Idiomas / Formação</span>
              <span className="font-headline text-headline-sm tabular-nums text-navy-900">{Math.round((m.breakdown.languages.score + m.breakdown.education.score) / 2)}%</span>
            </div>
          </div>

          {(m.highlights ?? []).length > 0 && (
            <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-3">
              <span className="font-label text-label-sm text-bridge-700">Pontos fortes deste match</span>
              <ul className="flex flex-wrap gap-2">
                {(m.highlights ?? []).map((h, i) => (
                  <li key={i} className="rounded-full bg-success-bg px-2.5 py-0.5 font-body text-body-sm text-light-on-surface">
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {m.gaps.length > 0 && (
            <div className="flex items-center gap-3 rounded border border-light-outline-variant bg-warning-bg p-4">
              <Lightbulb className="h-5 w-5 text-light-on-surface" />
              <p className="font-body text-body-md text-light-on-surface">
                <strong>Sugestão para subir para {Math.min(100, m.score + 6)}%:</strong>{" "}
                {m.suggestion ?? `destaque ${m.gaps.join(", ")} no topo do currículo antes de enviar.`}
              </p>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}