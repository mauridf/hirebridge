"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { buttonVariants } from "@/components/ui/button";
import { AnalyticsFilters, type AnalyticsPeriod } from "@/components/company/analytics/analytics-filters";
import { FunnelBars } from "@/components/company/analytics/funnel-bars";
import { TimeToHireList } from "@/components/company/analytics/time-to-hire-list";
import { SourcesList } from "@/components/company/analytics/sources-list";
import {
  getAnalyticsFunnel,
  getAnalyticsSources,
  getAnalyticsTimeToHire,
  analyticsPeriodRange,
  listCompanyJobs,
  type AnalyticsFunnel,
  type AnalyticsSources,
  type AnalyticsTimeToHire,
  type JobListItem,
} from "@/lib/company-api";

export default function AnalyticsFunilPage() {
  const params = useParams<{ companyId: string }>();
  const [period, setPeriod] = React.useState<AnalyticsPeriod>("30d");
  const [jobId, setJobId] = React.useState<string>("");
  const [jobs, setJobs] = React.useState<JobListItem[]>([]);
  const [funnel, setFunnel] = React.useState<AnalyticsFunnel | null>(null);
  const [sources, setSources] = React.useState<AnalyticsSources | null>(null);
  const [timeToHire, setTimeToHire] = React.useState<AnalyticsTimeToHire | null>(null);
  const [loading, setLoading] = React.useState(true);

  // Carrega vagas disponíveis para o filtro (uma vez)
  React.useEffect(() => {
    (async () => {
      try {
        const res = await listCompanyJobs(params.companyId, { pageSize: 100 });
        setJobs(res.items);
      } catch {
        // silencioso — filtro fica sem opções
      }
    })();
  }, [params.companyId]);

  // Recarrega dados quando período/vaga mudam
  React.useEffect(() => {
    let cancelled = false;
    const { from, to } = analyticsPeriodRange(period);
    (async () => {
      try {
        const filter = { from, to, jobId: jobId || undefined };
        const [f, s, t] = await Promise.all([
          getAnalyticsFunnel(params.companyId, filter),
          getAnalyticsSources(params.companyId, filter),
          getAnalyticsTimeToHire(params.companyId, filter),
        ]);
        if (cancelled) return;
        setFunnel(f);
        setSources(s);
        setTimeToHire(t);
      } catch {
        if (!cancelled) toast.error("Não foi possível carregar os analytics.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [params.companyId, period, jobId]);

  return (
    <CompanyLayout title="Analytics de funil">
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1">
            <AnalyticsFilters
              period={period}
              onPeriodChange={(p) => { setPeriod(p); setLoading(true); }}
              jobs={jobs}
              jobId={jobId}
              onJobChange={(id) => { setJobId(id); setLoading(true); }}
            />
          </div>
          <Link
            href={`/empresa/${params.companyId}/analytics/relatorios`}
            className={buttonVariants({ className: "shrink-0" })}
          >
            <Download className="h-4 w-4" /> Exportar relatório
          </Link>
        </div>

        {loading ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>
        ) : (
          <>
            {funnel ? (
              <FunnelBars
                stages={funnel.stages.map((s) => ({
                  stage: s.stage,
                  count: s.count,
                  conversionFromPrevious: s.conversionFromPrevious,
                  conversionFromTotal: s.conversionFromTotal,
                }))}
                total={funnel.totalApplications}
                hireRate={funnel.hireRate}
              />
            ) : (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Sem dados de funil para o período selecionado.
              </p>
            )}

            <section className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
              <div className="lg:col-span-6">
                <TimeToHireList
                  stages={(timeToHire?.stages ?? []).map((s) => ({
                    from: s.from,
                    to: s.to,
                    averageDays: s.averageDays,
                  }))}
                />
              </div>
              <div className="lg:col-span-6">
                <SourcesList sources={sources?.sources ?? []} />
              </div>
            </section>
          </>
        )}
      </div>
    </CompanyLayout>
  );
}
