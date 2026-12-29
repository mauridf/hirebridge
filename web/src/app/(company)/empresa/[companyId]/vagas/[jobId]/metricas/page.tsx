"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import { getJob, getJobStatsDetail, jobStatusLabel, jobStatusColor, type JobDetail, type JobStatsDetail } from "@/lib/company-api";

export default function MetricasVagaPage() {
  const params = useParams<{ companyId: string; jobId: string }>();
  const [job, setJob] = React.useState<JobDetail | null>(null);
  const [stats, setStats] = React.useState<JobStatsDetail | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      try {
        const [j, s] = await Promise.all([getJob(params.jobId), getJobStatsDetail(params.jobId)]);
        setJob(j);
        setStats(s);
      } catch {
        toast.error("Não foi possível carregar as métricas.");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.jobId]);

  if (loading || !job || !stats) {
    return <p className="p-gutter-xl font-body text-body-sm text-light-on-surface-variant">Carregando métricas...</p>;
  }

  const total = stats.totalApplications || 1;
  const conversion = (count: number) => Math.round((count / total) * 100);

  return (
    <CompanyLayout title={job.title}>
      <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-gutter-lg">
        <div className="flex items-center gap-3">
          <Link href={`/empresa/${params.companyId}/vagas`} className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">Vagas</Link>
          <span className="text-light-on-surface-variant">/</span>
          <h2 className="truncate font-headline text-headline-sm text-navy-900">{job.title}</h2>
          <span className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${jobStatusColor(job.status)}`}>{jobStatusLabel(job.status)}</span>
          <Link href={`/empresa/${params.companyId}/vagas/${params.jobId}/editar`} className="ml-auto font-label text-label-md text-bridge-700 hover:underline">Editar vaga</Link>
        </div>

        <nav aria-label="Seções da vaga" className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3">
          <Link href={`/empresa/${params.companyId}/vagas/${params.jobId}/pipeline`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">Pipeline ({stats.totalApplications})</Link>
          <Link href={`/empresa/${params.companyId}/vagas/${params.jobId}/candidatos`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">Candidatos</Link>
          <span className="rounded bg-light-primary-container px-3.5 py-1.5 font-label text-label-md text-light-on-primary-container">Métricas da vaga</span>
          <Link href={`/empresa/${params.companyId}/vagas/${params.jobId}/configuracoes`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">Configurações</Link>
          <Link href={`/empresa/${params.companyId}/vagas/${params.jobId}/preview`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">Preview público</Link>
        </nav>

        {/* KPIs */}
        <section className="grid grid-cols-1 gap-gutter-md md:grid-cols-4">
          <article className="flex flex-col gap-1 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <span className="font-label text-label-md text-light-on-surface-variant">Visualizações</span>
            <span className="font-headline text-headline-lg tabular-nums text-navy-900">{job.viewsCount}</span>
            <span className="font-body text-body-sm text-bridge-700">Taxa de candidatura: {job.viewsCount > 0 ? Math.round((stats.totalApplications / job.viewsCount) * 10000) / 100 : 0}%</span>
          </article>
          <article className="flex flex-col gap-1 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <span className="font-label text-label-md text-light-on-surface-variant">Candidaturas válidas</span>
            <span className="font-headline text-headline-lg tabular-nums text-navy-900">{stats.totalApplications}</span>
            <span className="font-body text-body-sm text-light-on-surface-variant">{stats.inReview} em revisão</span>
          </article>
          <article className="flex flex-col gap-1 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <span className="font-label text-label-md text-light-on-surface-variant">Contratações</span>
            <span className="font-headline text-headline-lg tabular-nums text-navy-900">{stats.hires}</span>
            <span className="font-body text-body-sm text-bridge-700">{stats.rejected} reprovadas · {stats.withdrawn} desistências</span>
          </article>
          <article className="flex flex-col gap-1 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <span className="font-label text-label-md text-light-on-surface-variant">SLA estourado</span>
            <span className="font-headline text-headline-lg tabular-nums text-navy-900">{stats.slaOverdue}</span>
            <span className="font-body text-body-sm text-light-on-surface-variant">candidaturas com SLA vencido</span>
          </article>
        </section>

        {/* Funil + Fontes */}
        <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
          <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-7">
            <h3 className="font-headline text-headline-sm text-navy-900">Conversão por etapa do funil</h3>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <div className="flex justify-between font-label text-label-md">
                  <span className="text-navy-900">Inscritos</span>
                  <span className="tabular-nums text-light-on-surface-variant">{stats.totalApplications} (100%)</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-light-surface-container">
                  <div className="h-full w-full rounded-full bg-navy-900" />
                </div>
              </div>
              {stats.byStage.map((s) => (
                <div key={s.stageId} className="flex flex-col gap-1">
                  <div className="flex justify-between font-label text-label-md">
                    <span className="text-navy-900">{s.name}</span>
                    <span className="tabular-nums text-light-on-surface-variant">{s.count} ({conversion(s.count)}%)</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-light-surface-container">
                    <div className="h-full rounded-full bg-bridge-500" style={{ width: `${conversion(s.count)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-5">
            <h3 className="font-headline text-headline-sm text-navy-900">Origem dos candidatos</h3>
            <div className="flex flex-col gap-3">
              {stats.bySource.length === 0 && (
                <p className="font-body text-body-sm text-light-on-surface-variant">Sem dados de origem ainda.</p>
              )}
              {stats.bySource.map((s) => (
                <div key={s.source} className="flex items-center justify-between rounded border border-light-outline-variant p-3">
                  <div>
                    <p className="font-label text-label-lg text-navy-900">{s.source}</p>
                  </div>
                  <span className="font-headline text-headline-sm tabular-nums text-navy-900">{s.count}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </CompanyLayout>
  );
}