"use client";

import * as React from "react";
import Link from "next/link";
import { ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import {
  AdminButton,
  AdminPageHeader,
  Badge,
  EmptyState,
  ErrorState,
  InfoBanner,
  KpiCard,
  Panel,
  PageSkeleton,
  TableWrap,
  Td,
  Th,
  buttonClasses,
} from "@/components/admin/admin-ui";
import { RevenueBarChart } from "@/components/admin/revenue-chart";
import { useAdminData } from "@/components/admin/hooks";
import {
  formatBRL,
  formatCompactBRL,
  formatNumber,
  formatRatePct,
  formatUsd,
  getAdminOverview,
  shortId,
  type AdminAlert,
  type AdminTone,
} from "@/lib/admin-api";

function alertBadge(severity: string): { tone: AdminTone; label: string } {
  const normalized = severity.trim().toLowerCase();
  if (normalized === "critical" || normalized === "high" || normalized === "error" || normalized === "danger") {
    return { tone: "danger", label: "Crítico" };
  }
  if (normalized === "warning" || normalized === "medium" || normalized === "warn") {
    return { tone: "warning", label: "Atenção" };
  }
  return { tone: "info", label: "Info" };
}

function alertAccent(severity: string): string {
  const { tone } = alertBadge(severity);
  if (tone === "danger") return "border-l-rose-400";
  if (tone === "warning") return "border-l-amber-400";
  return "border-l-sky-400";
}

export default function AdminCockpitPage() {
  const { data, loading, refreshing, error, reload } = useAdminData(
    () => getAdminOverview(),
    []
  );

  if (loading && !data) {
    return <PageSkeleton cards={4} />;
  }

  if (error && !data) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <AdminPageHeader
          title="Cockpit"
          subtitle="Visão executiva da plataforma · últimos 30 dias"
        />
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  if (!data) return null;

  const churnPct =
    Math.abs(data.churnRate) > 0 && Math.abs(data.churnRate) <= 1
      ? data.churnRate * 100
      : data.churnRate;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Cockpit"
        subtitle="Visão executiva da plataforma · últimos 30 dias"
        actions={
          <>
            <AdminButton variant="secondary" onClick={reload} loading={refreshing}>
              Atualizar
            </AdminButton>
            <Link href="/admin/financeiro" className={buttonClasses("primary")}>
              Ver financeiro
            </Link>
          </>
        }
      />

      {error && (
        <InfoBanner tone="warning">
          Não foi possível atualizar os indicadores: {error}
        </InfoBanner>
      )}

      <section
        aria-label="Indicadores principais"
        className="grid gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="MRR"
          value={formatBRL(data.mrrCents)}
          hint={`ARR ${formatCompactBRL(data.arrCents)}`}
        />
        <KpiCard
          label="Empresas ativas"
          value={formatNumber(data.activeCompanies)}
          hint={`${formatNumber(data.trialCompanies)} em trial`}
        />
        <KpiCard
          label="Candidatos ativos"
          value={formatNumber(data.activeCandidates)}
          hint={`${formatNumber(data.applications30d)} candidaturas em 30 dias`}
        />
        <KpiCard
          label="Churn mensal"
          value={formatRatePct(data.churnRate)}
          hint="Meta: abaixo de 3%"
          tone={churnPct > 3 ? "danger" : "success"}
        />
      </section>

      <div className="grid gap-gutter-lg xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="Receita (12 meses)"
          description={`ARR ${formatCompactBRL(data.arrCents)} · MRR atual ${formatBRL(data.mrrCents)}`}
          actions={
            <Link href="/admin/financeiro" className={buttonClasses("subtle")}>
              Abrir financeiro
            </Link>
          }
        >
          <RevenueBarChart series={data.revenueSeries} />
        </Panel>

        <div className="flex flex-col gap-gutter-md xl:col-span-4">
          <Link
            href="/admin/ia"
            className="block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-dark-primary/60"
          >
            <KpiCard
              className="h-full transition-colors hover:border-dark-primary"
              label="Uso e custo de IA (30 dias)"
              value={`${formatNumber(data.ai.runs30d)} execuções`}
              hint={`Custo: ${formatUsd(data.ai.costUsd)} · ${formatNumber(data.ai.failures)} falhas`}
              icon={<Sparkles size={18} aria-hidden="true" />}
            />
          </Link>
          <Link
            href="/admin/moderacao"
            className="block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-dark-primary/60"
          >
            <KpiCard
              className="h-full transition-colors hover:border-dark-primary"
              label="Fila de moderação"
              value={`${formatNumber(data.moderation.open)} denúncias abertas`}
              hint={`${formatNumber(data.moderation.resolved30d)} resolvidas nos últimos 30 dias`}
              tone={data.moderation.open > 0 ? "warning" : "default"}
              icon={<ShieldAlert size={18} aria-hidden="true" />}
            />
          </Link>
          <Link
            href="/admin/lgpd"
            className="block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-dark-primary/60"
          >
            <KpiCard
              className="h-full transition-colors hover:border-dark-primary"
              label="Solicitações LGPD"
              value={`${formatNumber(data.lgpd.pending)} pendentes`}
              hint={`${formatNumber(data.lgpd.overdue)} atrasadas · prazo legal de 15 dias`}
              tone={data.lgpd.overdue > 0 ? "danger" : data.lgpd.pending > 0 ? "warning" : "default"}
              icon={<ShieldCheck size={18} aria-hidden="true" />}
            />
          </Link>
        </div>
      </div>

      <div className="grid gap-gutter-lg xl:grid-cols-12">
        <Panel
          className="xl:col-span-7"
          title="Principais empresas por uso"
          description="Ordenadas por MRR"
          actions={
            <Link href="/admin/empresas" className={buttonClasses("subtle")}>
              Ver todas
            </Link>
          }
          bodyClassName="p-0"
        >
          {data.topCompanies.length === 0 ? (
            <EmptyState
              className="m-gutter-md border-0 bg-transparent"
              title="Sem empresas para exibir"
              description="As empresas aparecerão aqui conforme houver dados de uso e receita."
            />
          ) : (
            <TableWrap className="rounded-none border-0" minWidth={520} label="Principais empresas por uso">
              <thead>
                <tr>
                  <Th>Empresa</Th>
                  <Th>MRR</Th>
                  <Th className="text-right">Vagas ativas</Th>
                </tr>
              </thead>
              <tbody>
                {data.topCompanies.map((company) => (
                  <tr key={company.id} className="transition-colors hover:bg-dark-surface-container/50">
                    <Td>
                      <Link
                        href={`/admin/empresas/${company.id}`}
                        className="font-label text-label-md text-dark-on-surface hover:text-dark-primary hover:underline"
                      >
                        {company.name || shortId(company.id)}
                      </Link>
                    </Td>
                    <Td className="tabular-nums">{formatBRL(company.mrrCents)}</Td>
                    <Td className="text-right tabular-nums">{formatNumber(company.activeJobs)}</Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Panel>

        <Panel
          className="xl:col-span-5"
          title="Alertas de saúde"
          description="Sinais técnicos e operacionais"
          actions={
            <Link href="/admin/saude" className={buttonClasses("subtle")}>
              Ver saúde técnica
            </Link>
          }
        >
          {data.alerts.length === 0 ? (
            <EmptyState
              className="border-0 bg-transparent py-8"
              title="Nenhum alerta ativo"
              description="Todos os indicadores operacionais estão dentro do esperado."
            />
          ) : (
            <ul className="flex flex-col gap-2.5">
              {data.alerts.map((alert: AdminAlert, index) => {
                const meta = alertBadge(alert.severity);
                return (
                  <li
                    key={`${alert.message}-${index}`}
                    className={`flex items-start justify-between gap-3 rounded-lg border border-l-4 border-dark-outline-variant bg-dark-surface-container p-3 ${alertAccent(alert.severity)}`}
                  >
                    <p className="font-body text-body-md text-dark-on-surface">{alert.message}</p>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
