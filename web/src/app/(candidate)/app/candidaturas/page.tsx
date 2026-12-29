"use client";

import * as React from "react";
import Link from "next/link";
import {
  listApplications,
  statusLabel,
  statusColor,
  type ApplicationListItem,
} from "@/lib/candidate-api";

const FILTERS = [
  { key: "all", label: "Todas" },
  { key: "in_progress", label: "Em andamento" },
  { key: "interview", label: "Entrevistas" },
  { key: "closed", label: "Encerradas" },
];

function matchesFilter(app: ApplicationListItem, filter: string): boolean {
  if (filter === "all") return true;
  if (filter === "in_progress") return ["received", "screening", "offer"].includes(app.status);
  if (filter === "interview") return app.status === "interview";
  if (filter === "closed") return ["hired", "rejected", "withdrawn"].includes(app.status);
  return true;
}

export default function CandidaturasPage() {
  const [items, setItems] = React.useState<ApplicationListItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState("all");

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await listApplications();
      setItems(list);
    } catch {
      setItems([]);
      setLoadError("Não foi possível carregar suas candidaturas.");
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

  const filtered = items.filter((a) => matchesFilter(a, filter));
  const counts = {
    all: items.length,
    in_progress: items.filter((a) => matchesFilter(a, "in_progress")).length,
    interview: items.filter((a) => matchesFilter(a, "interview")).length,
    closed: items.filter((a) => matchesFilter(a, "closed")).length,
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-headline text-headline-md text-navy-900">Minhas candidaturas</h2>
        <Link
          href="/app/recomendadas"
          className="rounded bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-bridge-600"
        >
          Explorar vagas
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full px-3.5 py-1.5 font-label text-label-sm ${
              filter === f.key
                ? "bg-navy-900 text-dark-on-surface"
                : "border border-light-outline bg-light-surface text-light-on-surface hover:bg-light-surface-container"
            }`}
          >
            {f.label} ({counts[f.key as keyof typeof counts]})
          </button>
        ))}
      </div>

      {loading && <p className="font-body text-body-sm text-light-on-surface-variant">Carregando candidaturas...</p>}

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

      {!loading && !loadError && filtered.length === 0 && (
        <section className="flex flex-col items-start gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <p className="font-body text-body-md text-light-on-surface-variant">
            {items.length === 0
              ? "Você ainda não se candidatou a nenhuma vaga. Encontre oportunidades compatíveis com seu perfil e comece agora."
              : "Nenhuma candidatura encontrada nesse filtro."}
          </p>
          {items.length === 0 && (
            <Link
              href="/app/recomendadas"
              className="rounded bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-bridge-600"
            >
              Explorar vagas
            </Link>
          )}
        </section>
      )}

      {!loading && !loadError && filtered.length > 0 && (
        <section className="flex flex-col gap-3">
          {filtered.map((a) => (
            <Link
              key={a.id}
              href={`/app/candidaturas/${a.id}`}
              className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-5 transition-colors hover:border-bridge-500"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="font-title text-title-lg text-navy-900">{a.jobTitle}</h3>
                  <span className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${statusColor(a.status)}`}>
                    {statusLabel(a.status)}
                  </span>
                  {a.matchScore !== undefined && (
                    <span className="rounded-full bg-light-primary-container px-2.5 py-0.5 font-label text-label-sm tabular-nums text-light-on-primary-container">
                      {a.matchScore}% match
                    </span>
                  )}
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {a.companyName} · Enviada em {new Date(a.appliedAt).toLocaleDateString("pt-BR")}
                </p>
                {a.stageName && (
                  <p className="font-body text-body-sm text-bridge-700">Etapa atual: {a.stageName}</p>
                )}
                {a.nextStep && (
                  <p className="font-body text-body-sm text-light-on-surface">
                    Próximo passo: {a.nextStep}
                  </p>
                )}
                {a.resumeName && (
                  <p className="font-body text-body-sm text-light-on-surface-variant">Currículo enviado: {a.resumeName}</p>
                )}
              </div>
              <span className="font-label text-label-md text-bridge-700">Ver detalhes</span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
