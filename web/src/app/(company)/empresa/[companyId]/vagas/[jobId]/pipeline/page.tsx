"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Search } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Input } from "@/components/ui/input";
import {
  getJob,
  getJobPipeline,
  moveApplicationStage,
  matchScoreColor,
  type JobDetail,
  type JobPipeline,
  type PipelineCard,
} from "@/lib/company-api";

export default function PipelinePage() {
  const params = useParams<{ companyId: string; jobId: string }>();
  const [job, setJob] = React.useState<JobDetail | null>(null);
  const [pipeline, setPipeline] = React.useState<JobPipeline | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [q, setQ] = React.useState("");
  const [view, setView] = React.useState<"kanban" | "list">("kanban");

  const refresh = React.useCallback(async () => {
    try {
      const [j, p] = await Promise.all([getJob(params.jobId), getJobPipeline(params.jobId)]);
      setJob(j);
      setPipeline(p);
    } catch {
      toast.error("Não foi possível carregar o pipeline.");
    }
  }, [params.jobId]);

  React.useEffect(() => {
    let active = true;

    async function fetchPipeline() {
      try {
        const [j, p] = await Promise.all([getJob(params.jobId), getJobPipeline(params.jobId)]);
        if (active) {
          setJob(j);
          setPipeline(p);
        }
      } catch {
        if (active) toast.error("Não foi possível carregar o pipeline.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchPipeline();
    return () => { active = false; };
  }, [params.jobId]);

  async function handleMove(applicationId: string, targetStageId: string) {
    try {
      await moveApplicationStage(applicationId, targetStageId);
      await refresh();
      toast.success("Candidatura movida.");
    } catch {
      toast.error("Não foi possível mover a candidatura.");
    }
  }

  function matchesSearch(card: PipelineCard): boolean {
    if (!q.trim()) return true;
    const term = q.toLowerCase();
    return card.candidateName.toLowerCase().includes(term) || (card.candidateHeadline ?? "").toLowerCase().includes(term);
  }

  return (
    <CompanyLayout title={job?.title ?? "Pipeline"}>
      <div className="flex flex-col gap-gutter-lg">
        {/* Breadcrumb + ações */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link href={`/empresa/${params.companyId}/vagas`} className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
              Vagas
            </Link>
            <span className="text-light-on-surface-variant">/</span>
            <span className="font-headline text-title-lg text-navy-900">{job?.title ?? "Vaga"}</span>
            {job && <span className="rounded-full bg-success-bg px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">{job.status}</span>}
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/empresa/${params.companyId}/vagas/${params.jobId}/candidatos`}
              className="rounded border border-light-outline bg-light-surface px-3.5 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
            >
              Candidatos
            </Link>
            <Link
              href={`/empresa/${params.companyId}/vagas/${params.jobId}/editar`}
              className="rounded border border-light-outline bg-light-surface px-3.5 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
            >
              Editar vaga
            </Link>
          </div>
        </div>

        {/* Subheader */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface px-gutter-lg py-3">
          <p className="font-body text-body-md tabular-nums text-light-on-surface-variant">
            <strong className="text-light-on-surface">{pipeline?.totalApplications ?? 0}</strong> candidaturas ·{" "}
            <strong className="text-bridge-700">{pipeline?.slaOverdue ?? 0}</strong> com SLA estourado
          </p>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div className="inline-flex rounded border border-light-outline bg-light-surface-container p-0.5" role="group" aria-label="Modo de visualização">
              <button
                type="button"
                aria-pressed={view === "kanban"}
                onClick={() => setView("kanban")}
                className={
                  view === "kanban"
                    ? "rounded bg-light-surface px-3 py-1 font-label text-label-sm text-light-on-surface shadow-sm"
                    : "rounded px-3 py-1 font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface"
                }
              >
                Kanban
              </button>
              <button
                type="button"
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
                className={
                  view === "list"
                    ? "rounded bg-light-surface px-3 py-1 font-label text-label-sm text-light-on-surface shadow-sm"
                    : "rounded px-3 py-1 font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface"
                }
              >
                Lista
              </button>
            </div>
            <div className="relative w-48">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar candidato..." className="pl-10" />
            </div>
          </div>
        </div>

        {loading || !pipeline ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando pipeline...</p>
        ) : view === "list" ? (
          <div className="w-full overflow-x-auto rounded-md border border-light-outline-variant bg-light-surface">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container">
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Candidato</th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Etapa</th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Match</th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">SLA</th>
                  <th className="px-4 py-3 text-right font-label text-label-md text-light-on-surface-variant">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {pipeline.stages.flatMap((stage) =>
                  stage.cards.filter(matchesSearch).map((card) => (
                    <tr key={card.applicationId} className="hover:bg-light-surface-container-low">
                      <td className="px-4 py-3">
                        <Link
                          href={`/empresa/${params.companyId}/candidaturas/${card.applicationId}`}
                          className="font-title text-title-md text-light-on-surface hover:underline"
                        >
                          {card.candidateName}
                        </Link>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {card.candidateHeadline ?? "Candidato(a)"}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-body text-body-md text-light-on-surface">{stage.name}</td>
                      <td className="px-4 py-3">
                        {card.matchScore !== undefined ? (
                          <span className={`rounded-full px-2 py-0.5 font-label text-label-sm tabular-nums ${matchScoreColor(card.matchScore)}`}>
                            {card.matchScore}%
                          </span>
                        ) : (
                          <span className="font-body text-body-sm text-light-on-surface-variant">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm tabular-nums">
                        <span className={card.isSlaOverdue ? "font-label text-danger" : "text-light-on-surface-variant"}>
                          {card.isSlaOverdue
                            ? "SLA estourado"
                            : card.slaDaysRemaining !== undefined
                              ? `${card.slaDaysRemaining}d restantes`
                              : "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <select
                          aria-label={`Mover ${card.candidateName} para outra etapa`}
                          value=""
                          onChange={(e) => {
                            if (e.target.value) void handleMove(card.applicationId, e.target.value);
                          }}
                          className="rounded border border-light-outline bg-light-surface px-2 py-1 font-body text-body-sm focus:border-bridge-500 focus:outline-none"
                        >
                          <option value="">Mover para...</option>
                          {pipeline.stages
                            .filter((s) => s.stageId !== stage.stageId)
                            .map((s) => (
                              <option key={s.stageId} value={s.stageId}>{s.name}</option>
                            ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {pipeline.stages.every((s) => s.cards.filter(matchesSearch).length === 0) && (
              <p className="px-4 py-6 font-body text-body-sm text-light-on-surface-variant">
                Nenhum candidato encontrado.
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-5 items-start gap-gutter-md overflow-x-auto">
            {pipeline.stages.map((stage) => {
              const cards = stage.cards.filter(matchesSearch);
              return (
                <section key={stage.stageId} className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-low p-3">
                  <header className="flex items-center justify-between px-1">
                    <h2 className="font-title text-title-md text-light-on-surface">{stage.name}</h2>
                    <span className="rounded-full bg-light-surface-container-high px-2 py-0.5 font-label text-label-sm tabular-nums text-light-on-surface">{stage.count}</span>
                  </header>
                  <div className="flex flex-col gap-2.5">
                    {cards.length === 0 && (
                      <p className="px-1 font-body text-body-sm text-light-on-surface-variant">Sem candidatos.</p>
                    )}
                    {cards.map((card) => (
                      <article key={card.applicationId} className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-3.5 shadow-sm transition-colors hover:border-bridge-500">
                        <div className="flex items-center justify-between gap-2">
                          <Link href={`/empresa/${params.companyId}/candidaturas/${card.applicationId}`} className="font-title text-title-md text-light-on-surface hover:underline">
                            {card.candidateName}
                          </Link>
                          {card.matchScore !== undefined && (
                            <span className={`rounded-full px-2 py-0.5 font-label text-label-sm tabular-nums ${matchScoreColor(card.matchScore)}`}>
                              {card.matchScore}%
                            </span>
                          )}
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {card.candidateHeadline ?? "Candidato"}
                        </p>
                        <div className="flex items-center justify-between border-t border-light-outline-variant pt-1">
                          <span className={`font-body text-body-sm tabular-nums ${card.isSlaOverdue ? "font-label text-danger" : "text-light-on-surface-variant"}`}>
                            {card.isSlaOverdue ? `SLA estourado` : card.slaDaysRemaining !== undefined ? `${card.slaDaysRemaining}d restantes` : "—"}
                          </span>
                        </div>
                        {/* Mover para outra etapa */}
                        <select
                          value=""
                          onChange={(e) => { if (e.target.value) handleMove(card.applicationId, e.target.value); }}
                          className="w-full rounded border border-light-outline bg-light-surface px-2 py-1 font-body text-body-sm focus:border-bridge-500 focus:outline-none"
                        >
                          <option value="">Mover para...</option>
                          {pipeline.stages.filter((s) => s.stageId !== stage.stageId).map((s) => (
                            <option key={s.stageId} value={s.stageId}>{s.name}</option>
                          ))}
                        </select>
                      </article>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </CompanyLayout>
  );
}