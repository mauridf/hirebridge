"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AdminButton,
  AdminPageHeader,
  EmptyState,
  ErrorState,
  InfoBanner,
  KpiCard,
  PageSkeleton,
  Pagination,
  Panel,
  SelectField,
  StatusBadge,
  TableSkeleton,
  TableWrap,
  Td,
  Th,
  downloadCsv,
} from "@/components/admin/admin-ui";
import { RevenueBarChart, monthLabel } from "@/components/admin/revenue-chart";
import { useAdminData, useFilteredPage } from "@/components/admin/hooks";
import {
  formatBRL,
  formatCompactBRL,
  formatDate,
  formatNumber,
  getAdminMetrics,
  getAdminOverview,
  invoiceStatusMeta,
  listAdminInvoices,
  shortId,
  type AdminMetricPoint,
  type AdminOverview,
  type AdminRevenuePoint,
} from "@/lib/admin-api";

const PAGE_SIZE = 20;

const INVOICE_STATUS_OPTIONS = [
  { value: "", label: "Todos os status" },
  { value: "pending", label: "Pendente" },
  { value: "paid", label: "Paga" },
  { value: "overdue", label: "Vencida" },
  { value: "canceled", label: "Cancelada" },
  { value: "refunded", label: "Estornada" },
];

interface FinanceOverview {
  overview: AdminOverview;
  series: AdminRevenuePoint[];
  overdueCount: number | null;
}

function toRevenueSeries(points: AdminMetricPoint[]): AdminRevenuePoint[] {
  return points.map((point) => ({
    month: point.month,
    mrrCents: point.mrrCents,
    revenueCents: point.revenueCents,
  }));
}

export default function AdminFinanceiroPage() {
  const [status, setStatus] = React.useState("");
  const [page, setPage] = useFilteredPage(status);

  const finance = useAdminData<FinanceOverview>(async () => {
    const [overview, metrics, overdue] = await Promise.all([
      getAdminOverview(),
      getAdminMetrics().catch(() => [] as AdminMetricPoint[]),
      listAdminInvoices({ status: "overdue", page: 1, pageSize: 1 }).catch(() => null),
    ]);
    const series =
      overview.revenueSeries.length > 0 ? overview.revenueSeries : toRevenueSeries(metrics);
    return {
      overview,
      series,
      overdueCount: overdue ? overdue.total : null,
    };
  }, []);

  const invoices = useAdminData(
    () =>
      listAdminInvoices({
        status: status || undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
    [status, page]
  );

  const handleExport = () => {
    const items = invoices.data?.items ?? [];
    if (items.length === 0) {
      toast.info("Nada para exportar nesta página.");
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(
      `faturas-hirebridge-${stamp}.csv`,
      ["Número", "Empresa", "Valor (R$)", "Status", "Vencimento", "Pago em", "Criada em"],
      items.map((invoice) => [
        invoice.number,
        invoice.companyName,
        (invoice.amountCents / 100).toFixed(2).replace(".", ","),
        invoiceStatusMeta(invoice.status).label,
        formatDate(invoice.dueDate),
        formatDate(invoice.paidAt),
        formatDate(invoice.createdAt),
      ])
    );
    toast.success("CSV de faturas exportado.");
  };

  if (finance.loading && !finance.data) {
    return <PageSkeleton cards={5} />;
  }

  if (finance.error && !finance.data) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <AdminPageHeader
          title="Financeiro"
          subtitle="Receita recorrente, faturamento e inadimplência."
        />
        <ErrorState message={finance.error} onRetry={finance.reload} />
      </div>
    );
  }

  if (!finance.data) return null;

  const { overview, series, overdueCount } = finance.data;
  const lastPoint = series.length > 0 ? series[series.length - 1] : null;
  const receivedMonth = lastPoint ? lastPoint.revenueCents || lastPoint.mrrCents : null;
  const ticketMedio =
    overview.activeCompanies > 0
      ? Math.round(overview.mrrCents / overview.activeCompanies)
      : null;

  const items = invoices.data?.items ?? [];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Financeiro"
        subtitle="Receita recorrente, faturamento e inadimplência consolidados da plataforma."
        actions={
          <AdminButton variant="ghost" onClick={finance.reload} loading={finance.refreshing}>
            Atualizar
          </AdminButton>
        }
      />

      {finance.error && (
        <InfoBanner tone="warning">
          Não foi possível atualizar os indicadores financeiros: {finance.error}
        </InfoBanner>
      )}

      <section
        aria-label="Indicadores financeiros"
        className="grid gap-gutter-md sm:grid-cols-2 xl:grid-cols-5"
      >
        <KpiCard label="MRR" value={formatBRL(overview.mrrCents)} hint="receita recorrente mensal" />
        <KpiCard
          label="ARR"
          value={formatCompactBRL(overview.arrCents)}
          hint="receita anualizada"
        />
        <KpiCard
          label="Recebido no mês"
          value={receivedMonth === null ? "—" : formatBRL(receivedMonth)}
          hint={lastPoint ? `Competência ${monthLabel(lastPoint.month)}` : "sem série de receita"}
        />
        <KpiCard
          label="Inadimplência"
          value={overdueCount === null ? "—" : formatNumber(overdueCount)}
          hint="faturas vencidas em aberto"
          tone={overdueCount && overdueCount > 0 ? "danger" : "default"}
        />
        <KpiCard
          label="Ticket médio"
          value={ticketMedio === null ? "—" : formatBRL(ticketMedio)}
          hint="MRR por empresa ativa"
        />
      </section>

      <Panel
        title="Receita (12 meses)"
        description={`MRR atual ${formatBRL(overview.mrrCents)} · ARR ${formatCompactBRL(overview.arrCents)}`}
      >
        <RevenueBarChart
          series={series}
          emptyLabel="Sem série histórica de receita disponível."
        />
      </Panel>

      <Panel
        title="Faturas"
        description="Cobranças emitidas para as empresas"
        actions={
          <AdminButton
            variant="secondary"
            onClick={handleExport}
            disabled={items.length === 0}
          >
            Exportar CSV
          </AdminButton>
        }
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <SelectField
            label="Status da fatura"
            value={status}
            onChange={setStatus}
            options={INVOICE_STATUS_OPTIONS}
            className="w-full max-w-[220px]"
          />
          {invoices.refreshing && (
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Atualizando...
            </span>
          )}
        </div>

        {invoices.loading && !invoices.data ? (
          <TableSkeleton rows={6} cols={6} />
        ) : invoices.error && !invoices.data ? (
          <ErrorState message={invoices.error} onRetry={invoices.reload} />
        ) : items.length === 0 ? (
          <EmptyState
            title="Nenhuma fatura encontrada"
            description={
              status
                ? "Não há faturas com o status selecionado."
                : "Ainda não há faturas emitidas na plataforma."
            }
            action={
              status ? (
                <AdminButton variant="secondary" onClick={() => setStatus("")}>
                  Limpar filtro
                </AdminButton>
              ) : undefined
            }
          />
        ) : (
          <div className="flex flex-col gap-gutter-md">
            {invoices.error && (
              <InfoBanner tone="warning">
                Não foi possível atualizar a lista de faturas: {invoices.error}
              </InfoBanner>
            )}
            <div className={invoices.refreshing ? "opacity-60 transition-opacity" : undefined}>
              <TableWrap minWidth={960} label="Lista de faturas">
                <thead>
                  <tr>
                    <Th>Fatura</Th>
                    <Th>Empresa</Th>
                    <Th className="text-right">Valor</Th>
                    <Th>Status</Th>
                    <Th>Vencimento</Th>
                    <Th>Pago em</Th>
                    <Th>Criada em</Th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((invoice) => (
                    <tr
                      key={invoice.id}
                      className="transition-colors hover:bg-dark-surface-container/40"
                    >
                      <Td>
                        <div className="flex flex-col gap-0.5">
                          <span className="font-mono text-body-sm text-dark-on-surface">
                            {invoice.number || shortId(invoice.id)}
                          </span>
                          <span className="font-mono text-[11px] text-dark-on-surface-variant">
                            {shortId(invoice.id)}
                          </span>
                        </div>
                      </Td>
                      <Td>
                        {invoice.companyId ? (
                          <Link
                            href={`/admin/empresas/${invoice.companyId}`}
                            className="font-label text-label-md text-dark-on-surface hover:text-dark-primary hover:underline"
                          >
                            {invoice.companyName || shortId(invoice.companyId)}
                          </Link>
                        ) : (
                          <span>{invoice.companyName || "—"}</span>
                        )}
                      </Td>
                      <Td className="whitespace-nowrap text-right tabular-nums">
                        {formatBRL(invoice.amountCents)}
                      </Td>
                      <Td>
                        <StatusBadge meta={invoiceStatusMeta(invoice.status)} />
                      </Td>
                      <Td className="whitespace-nowrap">{formatDate(invoice.dueDate)}</Td>
                      <Td className="whitespace-nowrap">{formatDate(invoice.paidAt)}</Td>
                      <Td className="whitespace-nowrap">{formatDate(invoice.createdAt)}</Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            </div>
            <Pagination
              page={invoices.data?.page ?? page}
              pageSize={invoices.data?.pageSize ?? PAGE_SIZE}
              total={invoices.data?.total ?? 0}
              onPageChange={setPage}
              loading={invoices.refreshing}
            />
          </div>
        )}
      </Panel>
    </div>
  );
}
