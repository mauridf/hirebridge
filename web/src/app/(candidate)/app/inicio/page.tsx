"use client";

import * as React from "react";
import Link from "next/link";
import { Send, FileCheck2, Eye, CalendarDays, Sparkles, RefreshCw } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import {
  getCandidateDashboard,
  listApplications,
  listRecommendedJobs,
  statusLabel,
  statusColor,
  type CandidateDashboard,
  type ApplicationListItem,
  type RecommendedJobItem,
} from "@/lib/candidate-api";

const UPCOMING_TO_SHOW = 4;

export default function CandidateHomePage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = React.useState<CandidateDashboard | null>(null);
  const [applications, setApplications] = React.useState<ApplicationListItem[]>([]);
  const [recommended, setRecommended] = React.useState<RecommendedJobItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dash, apps, recs] = await Promise.all([
        getCandidateDashboard(),
        listApplications().catch(() => [] as ApplicationListItem[]),
        listRecommendedJobs().catch(() => [] as RecommendedJobItem[]),
      ]);
      setDashboard({
        ...dash,
        recommendedJobs: dash.recommendedJobs ?? [],
        upcomingInterviews: dash.upcomingInterviews ?? [],
      });
      setApplications(apps);
      setRecommended(recs);
    } catch {
      setError("Não foi possível carregar o painel agora.");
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

  const firstName = (user?.fullName ?? "Candidato").split(" ")[0];

  if (loading && !dashboard) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <p className="font-body text-body-sm text-light-on-surface-variant">Carregando seu painel...</p>
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <div className="flex flex-col gap-gutter-md rounded-md border border-danger bg-light-surface p-gutter-lg">
        <p className="font-body text-body-md text-light-on-surface">{error}</p>
        <div>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-2 rounded border border-light-outline bg-light-surface px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
          >
            <RefreshCw className="h-4 w-4" /> Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  if (!dashboard) return null;

  const completeness = dashboard.completeness ?? 0;
  const atsScore = dashboard.atsScore ?? null;
  const recentApplications = applications.slice(0, 3);
  const recommendedJobs: { key: string; title: string; companyName: string; score?: number; href: string }[] =
    recommended.length > 0
      ? recommended.slice(0, UPCOMING_TO_SHOW).map((j) => ({
          key: j.id,
          title: j.title,
          companyName: j.companyName,
          score: j.matchScore,
          href: `/vagas/${j.jobSlug ?? j.id}`,
        }))
      : dashboard.recommendedJobs.slice(0, UPCOMING_TO_SHOW).map((j) => ({
          key: j.jobId,
          title: j.title,
          companyName: j.companyName,
          score: j.score,
          href: `/vagas/${j.jobId}`,
        }));

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="flex max-w-xl flex-col gap-2">
          <h2 className="font-headline text-headline-md text-navy-900">Olá, {firstName}</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Seu perfil está{" "}
            <strong className="tabular-nums text-light-on-surface">{completeness}% completo</strong>. Complete as
            seções para aumentar seu match.
          </p>
          <div
            className="mt-1 h-2 w-full max-w-sm rounded-full bg-light-surface-container"
            role="progressbar"
            aria-label="Completude do perfil"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={completeness}
          >
            <div className="h-2 rounded-full bg-bridge-500" style={{ width: `${Math.min(100, Math.max(0, completeness))}%` }} />
          </div>
        </div>
        <Link
          href="/app/perfil"
          className="inline-flex items-center justify-center rounded bg-light-primary px-5 py-2.5 font-label text-label-lg text-light-on-primary hover:bg-bridge-600"
        >
          {completeness >= 100 ? "Revisar perfil" : "Completar perfil"}
        </Link>
      </section>

      <section className="grid grid-cols-1 gap-gutter-lg md:grid-cols-3">
        <article className="flex h-full flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-6 shadow-sm">
          <header className="flex items-center justify-between">
            <h3 className="font-title text-title-md text-light-on-surface-variant">Candidaturas</h3>
            <Send className="h-4 w-4 text-bridge-500" />
          </header>
          <div className="flex items-baseline gap-3">
            <p className="font-headline text-headline-lg tabular-nums text-light-on-surface">{dashboard.applicationsTotal}</p>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {dashboard.upcomingInterviews.length === 1
                ? "1 entrevista agendada"
                : `${dashboard.upcomingInterviews.length} entrevistas agendadas`}
            </span>
          </div>
        </article>

        <article className="flex h-full flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-6 shadow-sm">
          <header className="flex items-center justify-between">
            <h3 className="font-title text-title-md text-light-on-surface-variant">Score ATS</h3>
            <FileCheck2 className="h-4 w-4 text-success" />
          </header>
          <div className="flex items-baseline gap-3">
            <p className="font-headline text-headline-lg tabular-nums text-light-on-surface">
              {atsScore !== null ? atsScore : "—"}
            </p>
            <span className="font-body text-body-sm text-bridge-700">
              {atsScore !== null ? "último currículo analisado" : "Gere um currículo para calcular"}
            </span>
          </div>
        </article>

        <article className="flex h-full flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-6 shadow-sm">
          <header className="flex items-center justify-between">
            <h3 className="font-title text-title-md text-light-on-surface-variant">Visualizações</h3>
            <Eye className="h-4 w-4 text-coral-500" />
          </header>
          <div className="flex items-baseline gap-3">
            <p className="font-headline text-headline-lg tabular-nums text-light-on-surface">{dashboard.profileViews}</p>
            <span className="font-body text-body-sm text-light-on-surface-variant">no perfil público</span>
          </div>
        </article>
      </section>

      {dashboard.upcomingInterviews.length > 0 && (
        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-headline text-headline-sm text-navy-900">
              <CalendarDays className="h-4 w-4 text-bridge-700" /> Próximas entrevistas
            </h2>
            <Link href="/app/entrevistas" className="font-label text-label-md text-bridge-700 hover:underline">
              Ver todas
            </Link>
          </div>
          <ul className="divide-y divide-light-outline-variant">
            {dashboard.upcomingInterviews.map((it) => (
              <li key={it.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="font-title text-title-md text-light-on-surface">{it.title}</span>
                <span className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                  {new Date(it.scheduledAt).toLocaleString("pt-BR", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-2">
        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-sm text-navy-900">Candidaturas recentes</h2>
            <Link href="/app/candidaturas" className="font-label text-label-md text-bridge-700 hover:underline">
              Ver todas
            </Link>
          </div>
          {recentApplications.length === 0 ? (
            <div className="flex flex-col items-start gap-3 rounded border border-dashed border-light-outline-variant p-4">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Você ainda não se candidatou a nenhuma vaga.
              </p>
              <Link href="/app/recomendadas" className="font-label text-label-md text-bridge-700 hover:underline">
                Explorar vagas recomendadas
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-light-outline-variant">
              {recentApplications.map((a) => (
                <li key={a.id}>
                  <Link
                    href={`/app/candidaturas/${a.id}`}
                    className="flex items-center justify-between gap-3 px-1 py-3 hover:bg-light-surface-container-low"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-title text-title-md text-light-on-surface">{a.jobTitle}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {a.companyName} · {new Date(a.appliedAt).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 font-label text-label-sm ${statusColor(a.status)}`}>
                      {statusLabel(a.status)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-headline text-headline-sm text-navy-900">
              <Sparkles className="h-4 w-4 text-bridge-700" /> Vagas recomendadas para você
            </h2>
            <Link href="/app/recomendadas" className="font-label text-label-md text-bridge-700 hover:underline">
              Ver todas
            </Link>
          </div>
          {recommendedJobs.length === 0 ? (
            <p className="rounded border border-dashed border-light-outline-variant p-4 font-body text-body-sm text-light-on-surface-variant">
              Nenhuma recomendação ainda. Complete seu perfil e cadastre skills para receber sugestões.
            </p>
          ) : (
            <ul className="divide-y divide-light-outline-variant">
              {recommendedJobs.map((j) => (
                <li key={j.key} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-title text-title-md text-light-on-surface">{j.title}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">{j.companyName}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {j.score !== undefined && (
                      <span className="rounded-full bg-success-bg px-2.5 py-0.5 font-label text-label-sm tabular-nums text-light-on-surface">
                        {j.score}% match
                      </span>
                    )}
                    <Link href={j.href} className="font-label text-label-md text-bridge-700 hover:underline">
                      Ver vaga
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
