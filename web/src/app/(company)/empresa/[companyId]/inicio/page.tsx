"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import {
  getCompanyDashboard,
  listCompanyJobs,
  applicationStatusLabel,
  type CompanyDashboard,
  type JobListItem,
} from "@/lib/company-api";

export default function EmpresaInicioPage() {
  const params = useParams<{ companyId: string }>();
  const [dashboard, setDashboard] = React.useState<CompanyDashboard | null>(null);
  const [jobs, setJobs] = React.useState<JobListItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      try {
        const [d, j] = await Promise.all([
          getCompanyDashboard(params.companyId),
          listCompanyJobs(params.companyId, { status: "published", page: 1, pageSize: 5 }),
        ]);
        setDashboard(d);
        setJobs(j.items);
      } catch {
        toast.error("Não foi possível carregar o dashboard.");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.companyId]);

  return (
    <CompanyLayout title="Início">
      {loading || !dashboard ? (
        <p className="font-body text-body-sm text-light-on-surface-variant">Carregando dashboard...</p>
      ) : (
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Visão geral do recrutamento dos últimos 30 dias.
            </p>
            <Link
              href={`/empresa/${params.companyId}/vagas/nova`}
              className="inline-flex items-center gap-1.5 rounded bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-bridge-600"
            >
              + Nova vaga
            </Link>
          </div>

          {/* 4 KPIs */}
          <section className="grid grid-cols-1 items-stretch gap-gutter-md sm:grid-cols-2 lg:grid-cols-4">
            <article className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-5">
              <span className="font-label text-label-md text-light-on-surface-variant">Vagas ativas</span>
              <p className="font-headline text-headline-lg tabular-nums text-navy-900">{dashboard.jobs.active}</p>
              <Link href={`/empresa/${params.companyId}/vagas`} className="font-body text-body-sm text-bridge-700 hover:underline">
                Gerenciar vagas
              </Link>
            </article>
            <article className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-5">
              <span className="font-label text-label-md text-light-on-surface-variant">Novas candidaturas</span>
              <p className="font-headline text-headline-lg tabular-nums text-navy-900">{dashboard.applications.new}</p>
              <span className="font-body text-body-sm text-light-on-surface-variant">nos últimos 30 dias</span>
            </article>
            <article className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-5">
              <span className="font-label text-label-md text-light-on-surface-variant">Candidaturas em revisão</span>
              <p className="font-headline text-headline-lg tabular-nums text-navy-900">{dashboard.applications.inReview}</p>
              <span className="font-body text-body-sm text-light-on-surface-variant">triagem e entrevista</span>
            </article>
            <article className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-5">
              <span className="font-label text-label-md text-light-on-surface-variant">Tempo até contratação</span>
              <p className="font-headline text-headline-lg tabular-nums text-navy-900">
                {dashboard.timeToHireDays ? `${Math.round(dashboard.timeToHireDays)}d` : "—"}
              </p>
              <span className="font-body text-body-sm text-bridge-700">média dos últimos 30 dias</span>
            </article>
          </section>

          {/* Funil + Entrevistas */}
          <section className="grid grid-cols-1 items-stretch gap-gutter-lg lg:grid-cols-12">
            <article className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-headline-sm text-navy-900">Funil de seleção</h2>
                <Link href={`/empresa/${params.companyId}/analytics`} className="shrink-0 font-label text-label-md text-bridge-700 hover:underline">
                  Ver funil
                </Link>
              </div>
              <div className="flex flex-col gap-3">
                {dashboard.funnel.length === 0 && (
                  <p className="font-body text-body-sm text-light-on-surface-variant">Sem dados de funil ainda.</p>
                )}
                {dashboard.funnel.map((f) => (
                  <div key={f.stage} className="flex flex-col gap-1">
                    <div className="flex justify-between font-body text-body-sm">
                      <span className="text-light-on-surface">{applicationStatusLabel(f.stage)}</span>
                      <span className="font-label text-label-sm tabular-nums text-navy-900">{f.count} ({f.conversion}%)</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-light-surface-container">
                      <div className="h-2.5 rounded-full bg-bridge-500" style={{ width: `${Math.min(100, f.conversion)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm text-navy-900">Vagas publicadas</h2>
                <Link href={`/empresa/${params.companyId}/vagas`} className="font-label text-label-md text-bridge-700 hover:underline">
                  Ver todas
                </Link>
              </div>
              <div className="flex flex-col gap-3">
                {jobs.length === 0 && (
                  <p className="font-body text-body-sm text-light-on-surface-variant">Nenhuma vaga publicada ainda.</p>
                )}
                {jobs.map((j) => (
                  <Link key={j.id} href={`/empresa/${params.companyId}/vagas/${j.id}/pipeline`} className="flex items-center justify-between gap-3 rounded-md border border-light-outline-variant p-3.5 hover:border-bridge-500">
                    <div>
                      <p className="font-title text-title-md text-light-on-surface">{j.title}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">{j.area ?? ""}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-light-primary-container px-2.5 py-1 font-label text-label-sm tabular-nums text-light-on-primary-container">
                      {j.applicationsCount} candidaturas
                    </span>
                  </Link>
                ))}
              </div>
            </article>
          </section>
        </div>
      )}
    </CompanyLayout>
  );
}