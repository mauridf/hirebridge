"use client";

import * as React from "react";
import {
  AdminButton,
  AdminPageHeader,
  EmptyState,
  ErrorState,
  InfoBanner,
  KpiCard,
  PageSkeleton,
  Panel,
  StatusBadge,
  TableWrap,
  Td,
  Th,
} from "@/components/admin/admin-ui";
import { useAdminData } from "@/components/admin/hooks";
import {
  formatNumber,
  formatPercent,
  getAdminHealth,
  healthStatusMeta,
} from "@/lib/admin-api";

const AUTO_REFRESH_MS = 30_000;

function formatLatency(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return "—";
  if (ms >= 1000) {
    return `${(ms / 1000).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} s`;
  }
  return `${Math.round(ms)} ms`;
}

export default function AdminSaudePage() {
  const { data, loading, refreshing, error, reload } = useAdminData(async () => {
    const health = await getAdminHealth();
    return { health, fetchedAt: new Date().toISOString() };
  }, []);

  React.useEffect(() => {
    const timer = setInterval(() => {
      reload();
    }, AUTO_REFRESH_MS);
    return () => clearInterval(timer);
  }, [reload]);

  if (loading && !data) {
    return <PageSkeleton cards={4} />;
  }

  if (error && !data) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <AdminPageHeader
          title="Saúde técnica"
          subtitle="Status dos serviços, dependências e métricas operacionais."
        />
        <ErrorState
          title="Não foi possível consultar a saúde técnica"
          message={error}
          onRetry={reload}
        />
        <p className="font-body text-body-sm text-dark-on-surface-variant">
          Nova tentativa automática a cada 30 segundos.
        </p>
      </div>
    );
  }

  if (!data) return null;

  const { health, fetchedAt } = data;
  const statusMeta = healthStatusMeta(health.status);
  const bannerTone =
    statusMeta.tone === "success"
      ? "success"
      : statusMeta.tone === "warning"
        ? "warning"
        : statusMeta.tone === "danger"
          ? "danger"
          : "info";
  const { metrics } = health;
  const p95Tone = metrics.apiP95Ms > 1000 ? "danger" : metrics.apiP95Ms > 300 ? "warning" : "success";
  const errorRateTone = metrics.errorRatePct >= 5 ? "danger" : metrics.errorRatePct >= 1 ? "warning" : "success";

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Saúde técnica"
        subtitle="Status dos serviços, dependências e métricas operacionais · atualização automática a cada 30 segundos."
        actions={
          <>
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Atualizado às{" "}
              {new Date(fetchedAt).toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
            </span>
            <AdminButton variant="primary" onClick={reload} loading={refreshing}>
              Atualizar agora
            </AdminButton>
          </>
        }
      />

      {error && (
        <InfoBanner tone="warning">
          A última atualização falhou: {error}. Os dados exibidos podem estar desatualizados.
        </InfoBanner>
      )}

      <InfoBanner tone={bannerTone}>
        {statusMeta.tone === "success"
          ? "Todos os serviços monitorados estão operacionais."
          : `Status geral da plataforma: ${statusMeta.label}. Verifique os checks abaixo.`}
      </InfoBanner>

      <section
        aria-label="Indicadores de saúde"
        className="grid gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Status geral"
          value={<StatusBadge meta={statusMeta} className="text-label-md" />}
          hint="consolidação dos checks"
        />
        <KpiCard
          label="Latência p95 da API"
          value={formatLatency(metrics.apiP95Ms)}
          hint="limite saudável: até 300 ms"
          tone={p95Tone}
        />
        <KpiCard
          label="Taxa de erro"
          value={formatPercent(metrics.errorRatePct, 2)}
          hint="requisições com erro"
          tone={errorRateTone}
        />
        <KpiCard
          label="Requisições (24h)"
          value={formatNumber(metrics.requests24h)}
          hint="volume diário da API"
        />
      </section>

      <div className="grid gap-gutter-lg xl:grid-cols-12">
        <Panel
          className="xl:col-span-8"
          title="Checks de serviços"
          description={`${health.checks.length} componente(s) monitorado(s)`}
          bodyClassName="p-0"
        >
          {health.checks.length === 0 ? (
            <EmptyState
              className="m-gutter-md border-0 bg-transparent"
              title="Nenhum check retornado"
              description="O endpoint de saúde não retornou componentes para monitoramento."
            />
          ) : (
            <TableWrap className="rounded-none border-0" minWidth={620} label="Checks de saúde">
              <thead>
                <tr>
                  <Th>Serviço</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Latência</Th>
                  <Th>Detalhes</Th>
                </tr>
              </thead>
              <tbody>
                {health.checks.map((check, index) => (
                  <tr
                    key={`${check.name}-${index}`}
                    className="transition-colors hover:bg-dark-surface-container/40"
                  >
                    <Td>
                      <span className="font-label text-label-md text-dark-on-surface">
                        {check.name || `Componente ${index + 1}`}
                      </span>
                    </Td>
                    <Td>
                      <StatusBadge meta={healthStatusMeta(check.status)} />
                    </Td>
                    <Td className="whitespace-nowrap text-right tabular-nums">
                      {formatLatency(check.latencyMs)}
                    </Td>
                    <Td className="text-dark-on-surface-variant">
                      {check.detail || "—"}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Panel>

        <Panel
          className="xl:col-span-4"
          title="Métricas operacionais"
          description="Últimas 24 horas"
        >
          <dl className="flex flex-col gap-4">
            <div className="rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3.5">
              <dt className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
                Latência p95 da API
              </dt>
              <dd className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-headline text-headline-sm tabular-nums text-dark-on-surface">
                  {formatLatency(metrics.apiP95Ms)}
                </span>
                <span className="font-body text-body-sm text-dark-on-surface-variant">
                  meta ≤ 300 ms
                </span>
              </dd>
            </div>
            <div className="rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3.5">
              <dt className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
                Taxa de erro
              </dt>
              <dd className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-headline text-headline-sm tabular-nums text-dark-on-surface">
                  {formatPercent(metrics.errorRatePct, 2)}
                </span>
                <span className="font-body text-body-sm text-dark-on-surface-variant">
                  meta &lt; 1%
                </span>
              </dd>
            </div>
            <div className="rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3.5">
              <dt className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
                Requisições nas últimas 24h
              </dt>
              <dd className="mt-1 font-headline text-headline-sm tabular-nums text-dark-on-surface">
                {formatNumber(metrics.requests24h)}
              </dd>
            </div>
          </dl>
          <p className="mt-4 font-body text-body-sm text-dark-on-surface-variant">
            Os indicadores são recalculados a cada consulta ao endpoint{" "}
            <code className="font-mono text-[12px]">/admin/health</code>.
          </p>
        </Panel>
      </div>
    </div>
  );
}
