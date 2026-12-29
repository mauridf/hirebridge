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
  listJobApplications,
  applicationStatusLabel,
  matchScoreColor,
  formatDateBR,
  type JobDetail,
  type JobPipeline,
  type JobApplicationItem,
} from "@/lib/company-api";

const STATUS_OPTIONS = [
  "received",
  "screening",
  "interview",
  "offer",
  "hired",
  "rejected",
  "withdrawn",
  "talent_pool",
];

export default function CandidatosDaVagaPage() {
  const params = useParams<{ companyId: string; jobId: string }>();
  const [job, setJob] = React.useState<JobDetail | null>(null);
  const [pipeline, setPipeline] = React.useState<JobPipeline | null>(null);
  const [items, setItems] = React.useState<JobApplicationItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [statusFilter, setStatusFilter] = React.useState("");
  const [stageFilter, setStageFilter] = React.useState("");
  const [q, setQ] = React.useState("");

  React.useEffect(() => {
    let active = true;

    (async () => {
      try {
        const [j, pl, apps] = await Promise.all([
          getJob(params.jobId).catch(() => null),
          getJobPipeline(params.jobId).catch(() => null),
          listJobApplications(params.jobId),
        ]);
        if (!active) return;
        setJob(j);
        setPipeline(pl);
        setItems(apps);
      } catch {
        if (active) toast.error("Não foi possível carregar os candidatos da vaga.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [params.jobId]);

  // Mapa auxiliar: applicationId -> nome do candidato / headline (via pipeline)
  const cardById = React.useMemo(() => {
    const map = new Map<string, { candidateName?: string; candidateHeadline?: string }>();
    pipeline?.stages.forEach((s) => {
      s.cards.forEach((c) => {
        map.set(c.applicationId, {
          candidateName: c.candidateName,
          candidateHeadline: c.candidateHeadline,
        });
      });
    });
    return map;
  }, [pipeline]);

  // Mapa auxiliar: stageId -> nome da etapa
  const stageNameById = React.useMemo(() => {
    const map = new Map<string, string>();
    pipeline?.stages.forEach((s) => map.set(s.stageId, s.name));
    job?.stages?.forEach((s) => {
      if (s.id) map.set(s.id, s.name);
    });
    return map;
  }, [pipeline, job]);

  const stageOptions = React.useMemo(() => {
    const opts: { id: string; name: string }[] = [];
    const seen = new Set<string>();
    pipeline?.stages.forEach((s) => {
      if (!seen.has(s.stageId)) {
        seen.add(s.stageId);
        opts.push({ id: s.stageId, name: s.name });
      }
    });
    items.forEach((it) => {
      if (it.stageId && !seen.has(it.stageId)) {
        seen.add(it.stageId);
        opts.push({ id: it.stageId, name: stageNameById.get(it.stageId) ?? "Etapa" });
      }
    });
    return opts;
  }, [pipeline, items, stageNameById]);

  const filtered = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter((it) => {
      if (statusFilter && it.status !== statusFilter) return false;
      if (stageFilter && it.stageId !== stageFilter) return false;
      if (term) {
        const name = (it.candidateName ?? cardById.get(it.id)?.candidateName ?? it.id).toLowerCase();
        if (!name.includes(term)) return false;
      }
      return true;
    });
  }, [items, statusFilter, stageFilter, q, cardById]);

  const base = `/empresa/${params.companyId}/vagas/${params.jobId}`;

  return (
    <CompanyLayout title={job ? `Candidatos — ${job.title}` : "Candidatos da vaga"}>
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-gutter-lg">
        <div className="flex items-center gap-3">
          <Link
            href={`/empresa/${params.companyId}/vagas`}
            className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
          >
            Vagas
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h2 className="truncate font-headline text-headline-sm text-navy-900">
            {job?.title ?? "Vaga"}
          </h2>
        </div>

        <nav aria-label="Seções da vaga" className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3">
          <Link href={`${base}/pipeline`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">
            Pipeline
          </Link>
          <span className="rounded bg-light-primary-container px-3.5 py-1.5 font-label text-label-md text-light-on-primary-container">
            Candidatos
          </span>
          <Link href={`${base}/metricas`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">
            Métricas da vaga
          </Link>
          <Link href={`${base}/configuracoes`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">
            Configurações
          </Link>
          <Link href={`${base}/preview`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">
            Preview público
          </Link>
        </nav>

        {/* Filtros */}
        <section className="flex flex-wrap items-end gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-md">
          <div className="flex min-w-56 flex-1 flex-col gap-1">
            <label htmlFor="filtro-status" className="font-label text-label-sm text-light-on-surface-variant">
              Status
            </label>
            <select
              id="filtro-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md focus:border-bridge-500 focus:outline-none"
            >
              <option value="">Todos os status</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{applicationStatusLabel(s)}</option>
              ))}
            </select>
          </div>
          <div className="flex min-w-56 flex-1 flex-col gap-1">
            <label htmlFor="filtro-etapa" className="font-label text-label-sm text-light-on-surface-variant">
              Etapa
            </label>
            <select
              id="filtro-etapa"
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md focus:border-bridge-500 focus:outline-none"
            >
              <option value="">Todas as etapas</option>
              {stageOptions.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="flex min-w-56 flex-1 flex-col gap-1">
            <label htmlFor="filtro-busca" className="font-label text-label-sm text-light-on-surface-variant">
              Buscar
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
              <Input
                id="filtro-busca"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Nome do candidato..."
                className="pl-10"
              />
            </div>
          </div>
        </section>

        {loading ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando candidatos...</p>
        ) : items.length === 0 ? (
          <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Nenhuma candidatura recebida para esta vaga ainda.
            </p>
          </section>
        ) : filtered.length === 0 ? (
          <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Nenhum candidato encontrado com esses filtros.
            </p>
          </section>
        ) : (
          <section className="overflow-x-auto rounded-md border border-light-outline-variant bg-light-surface">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container">
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Candidato</th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Etapa</th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Status</th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Match</th>
                  <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Candidatura</th>
                  <th className="px-4 py-3 text-right font-label text-label-md text-light-on-surface-variant">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filtered.map((it) => {
                  const card = cardById.get(it.id);
                  const name = it.candidateName ?? card?.candidateName ?? `Candidato(a) #${it.id.slice(0, 8)}`;
                  const headline = it.candidateHeadline ?? card?.candidateHeadline;
                  const stageName = it.stageId
                    ? stageNameById.get(it.stageId) ?? "—"
                    : "—";
                  return (
                    <tr key={it.id} className="hover:bg-light-surface-container-low">
                      <td className="px-4 py-3.5">
                        <p className="font-title text-title-md text-navy-900">{name}</p>
                        {headline && (
                          <p className="font-body text-body-sm text-light-on-surface-variant">{headline}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface">{stageName}</td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">
                          {applicationStatusLabel(it.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {typeof it.matchScore === "number" ? (
                          <span className={`rounded-full px-2.5 py-0.5 font-label text-label-sm tabular-nums ${matchScoreColor(it.matchScore)}`}>
                            {it.matchScore}%
                          </span>
                        ) : (
                          <span className="font-body text-body-sm text-light-on-surface-variant">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                        {formatDateBR(it.appliedAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          href={`/empresa/${params.companyId}/candidaturas/${it.id}`}
                          className="rounded bg-light-primary px-3 py-1.5 font-label text-label-sm text-light-on-primary hover:bg-bridge-600"
                        >
                          Ver perfil
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </CompanyLayout>
  );
}
