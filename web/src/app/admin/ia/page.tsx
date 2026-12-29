"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  AdminPageHeader,
  EmptyState,
  ErrorState,
  InfoBanner,
  KpiCard,
  PageSkeleton,
  Panel,
  TableWrap,
  Td,
  Th,
} from "@/components/admin/admin-ui";
import { useAdminData } from "@/components/admin/hooks";
import {
  formatNumber,
  formatPercent,
  formatUsd,
  getAdminAiUsage,
  shortId,
} from "@/lib/admin-api";

const PERIOD_OPTIONS = [
  { days: 7, label: "7 dias" },
  { days: 30, label: "30 dias" },
  { days: 90, label: "90 dias" },
];

function formatLatency(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "—";
  if (ms >= 1000) return `${(ms / 1000).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} s`;
  return `${Math.round(ms)} ms`;
}

export default function AdminIaPage() {
  const [days, setDays] = React.useState(30);
  const { data, loading, refreshing, error, reload } = useAdminData(
    () => getAdminAiUsage(days),
    [days]
  );

  if (loading && !data) {
    return <PageSkeleton cards={4} />;
  }

  if (error && !data) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <AdminPageHeader
          title="IA & Custos"
          subtitle="Consumo de IA por período, provedor, modelo e empresa."
        />
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  if (!data) return null;

  const { totals, byProvider, byModel, byCompany } = data;
  const totalCost = totals.costUsd;
  const periodLabel = PERIOD_OPTIONS.find((option) => option.days === days)?.label ?? `${days} dias`;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="IA & Custos"
        subtitle={`Uso de inteligência artificial nos últimos ${periodLabel.toLowerCase()}.`}
        actions={
          <div
            role="group"
            aria-label="Período de análise"
            className="inline-flex rounded-lg border border-dark-outline bg-dark-surface-container p-0.5"
          >
            {PERIOD_OPTIONS.map((option) => {
              const active = option.days === days;
              return (
                <button
                  key={option.days}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDays(option.days)}
                  className={cn(
                    "rounded-md px-3 py-1.5 font-label text-label-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-dark-primary/60",
                    active
                      ? "bg-dark-surface-container-high text-dark-on-surface"
                      : "text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface"
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        }
      />

      {error && (
        <InfoBanner tone="warning">
          Não foi possível atualizar os dados de IA: {error}
        </InfoBanner>
      )}

      <section
        aria-label="Indicadores de IA"
        className={cn(
          "grid gap-gutter-md sm:grid-cols-2 xl:grid-cols-4",
          refreshing && "opacity-60 transition-opacity"
        )}
      >
        <KpiCard
          label="Execuções totais"
          value={formatNumber(totals.runs)}
          hint={`últimos ${periodLabel.toLowerCase()}`}
        />
        <KpiCard
          label="Custo acumulado"
          value={formatUsd(totalCost)}
          hint="somatório de provedores e modelos"
        />
        <KpiCard
          label="Taxa de sucesso"
          value={formatPercent(totals.successRatePct, 1)}
          hint={`${formatNumber(totals.failures)} falha(s) registradas`}
          tone={
            totals.runs === 0
              ? "default"
              : totals.successRatePct >= 98
                ? "success"
                : totals.successRatePct >= 90
                  ? "warning"
                  : "danger"
          }
        />
        <KpiCard
          label="Falhas"
          value={formatNumber(totals.failures)}
          hint="execuções com erro"
          tone={totals.failures > 0 ? "danger" : "success"}
        />
      </section>

      <div className={cn("grid gap-gutter-lg lg:grid-cols-2", refreshing && "opacity-60 transition-opacity")}>
        <Panel
          title="Por provedor"
          description="Distribuição de execuções e custo por provedor"
          bodyClassName="p-0"
        >
          {byProvider.length === 0 ? (
            <EmptyState
              className="m-gutter-md border-0 bg-transparent"
              title="Sem consumo por provedor"
              description="Não há execuções de IA registradas neste período."
            />
          ) : (
            <TableWrap className="rounded-none border-0" minWidth={480} label="Consumo por provedor">
              <thead>
                <tr>
                  <Th>Provedor</Th>
                  <Th className="text-right">Execuções</Th>
                  <Th className="text-right">Custo (US$)</Th>
                  <Th className="text-right">Falhas</Th>
                </tr>
              </thead>
              <tbody>
                {byProvider.map((provider) => {
                  const share = totals.runs > 0 ? (provider.runs / totals.runs) * 100 : 0;
                  return (
                    <tr
                      key={provider.provider}
                      className="transition-colors hover:bg-dark-surface-container/40"
                    >
                      <Td>
                        <div className="flex flex-col gap-1">
                          <span className="font-label text-label-md text-dark-on-surface">
                            {provider.provider || "—"}
                          </span>
                          <span className="flex items-center gap-2">
                            <span className="h-1.5 w-24 overflow-hidden rounded-full bg-dark-surface-container-high">
                              <span
                                className="block h-full rounded-full bg-bridge-500"
                                style={{ width: `${Math.min(100, Math.max(0, share))}%` }}
                              />
                            </span>
                            <span className="font-body text-body-sm tabular-nums text-dark-on-surface-variant">
                              {formatPercent(share, 1)}
                            </span>
                          </span>
                        </div>
                      </Td>
                      <Td className="text-right tabular-nums">{formatNumber(provider.runs)}</Td>
                      <Td className="whitespace-nowrap text-right tabular-nums">
                        {formatUsd(provider.costUsd)}
                      </Td>
                      <Td className="text-right tabular-nums">
                        <span className={provider.failures > 0 ? "text-rose-300" : undefined}>
                          {formatNumber(provider.failures)}
                        </span>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
          )}
        </Panel>

        <Panel
          title="Por modelo"
          description="Execuções, custo e latência média por modelo"
          bodyClassName="p-0"
        >
          {byModel.length === 0 ? (
            <EmptyState
              className="m-gutter-md border-0 bg-transparent"
              title="Sem consumo por modelo"
              description="Não há execuções de IA registradas neste período."
            />
          ) : (
            <TableWrap className="rounded-none border-0" minWidth={480} label="Consumo por modelo">
              <thead>
                <tr>
                  <Th>Modelo</Th>
                  <Th className="text-right">Execuções</Th>
                  <Th className="text-right">Custo (US$)</Th>
                  <Th className="text-right">Latência média</Th>
                </tr>
              </thead>
              <tbody>
                {byModel.map((model) => (
                  <tr
                    key={model.model}
                    className="transition-colors hover:bg-dark-surface-container/40"
                  >
                    <Td>
                      <span className="font-mono text-body-md text-dark-on-surface">
                        {model.model || "—"}
                      </span>
                    </Td>
                    <Td className="text-right tabular-nums">{formatNumber(model.runs)}</Td>
                    <Td className="whitespace-nowrap text-right tabular-nums">
                      {formatUsd(model.costUsd)}
                    </Td>
                    <Td className="whitespace-nowrap text-right tabular-nums">
                      {formatLatency(model.avgLatencyMs)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Panel>
      </div>

      <Panel
        title="Maior consumo por empresa"
        description="Empresas com mais execuções de IA no período"
        bodyClassName="p-0"
        className={refreshing ? "opacity-60 transition-opacity" : undefined}
      >
        {byCompany.length === 0 ? (
          <EmptyState
            className="m-gutter-md border-0 bg-transparent"
            title="Sem consumo por empresa"
            description="Não há execuções de IA vinculadas a empresas neste período."
          />
        ) : (
          <TableWrap className="rounded-none border-0" minWidth={640} label="Consumo por empresa">
            <thead>
              <tr>
                <Th>Empresa</Th>
                <Th className="text-right">Execuções</Th>
                <Th className="text-right">Custo (US$)</Th>
                <Th className="text-right">Participação no custo</Th>
              </tr>
            </thead>
            <tbody>
              {byCompany.map((company) => {
                const costShare = totalCost > 0 ? (company.costUsd / totalCost) * 100 : 0;
                const runShare = totals.runs > 0 ? (company.runs / totals.runs) * 100 : 0;
                return (
                  <tr
                    key={company.companyId || company.companyName}
                    className="transition-colors hover:bg-dark-surface-container/40"
                  >
                    <Td>
                      <Link
                        href={`/admin/empresas/${company.companyId}`}
                        className="font-label text-label-md text-dark-on-surface hover:text-dark-primary hover:underline"
                      >
                        {company.companyName || shortId(company.companyId)}
                      </Link>
                    </Td>
                    <Td className="text-right tabular-nums">
                      <span className="block">{formatNumber(company.runs)}</span>
                      <span className="block font-body text-body-sm text-dark-on-surface-variant">
                        {formatPercent(runShare, 1)} das execuções
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap text-right tabular-nums">
                      {formatUsd(company.costUsd)}
                    </Td>
                    <Td>
                      <div className="flex items-center justify-end gap-2">
                        <span className="h-1.5 w-28 overflow-hidden rounded-full bg-dark-surface-container-high">
                          <span
                            className="block h-full rounded-full bg-bridge-500"
                            style={{ width: `${Math.min(100, Math.max(0, costShare))}%` }}
                          />
                        </span>
                        <span className="w-12 text-right font-label text-label-md tabular-nums text-dark-on-surface-variant">
                          {formatPercent(costShare, 1)}
                        </span>
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrap>
        )}
      </Panel>
    </div>
  );
}
