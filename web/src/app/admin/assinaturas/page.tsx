"use client";

import * as React from "react";
import Link from "next/link";
import {
  AdminButton,
  AdminPageHeader,
  EmptyState,
  ErrorState,
  FilterBar,
  InfoBanner,
  KpiCard,
  Pagination,
  SelectField,
  StatusBadge,
  TableSkeleton,
  TableWrap,
  Td,
  Th,
  buttonClasses,
} from "@/components/admin/admin-ui";
import { useAdminData, useFilteredPage } from "@/components/admin/hooks";
import {
  formatBRL,
  formatDate,
  formatNumber,
  getAdminOverview,
  listAdminSubscriptions,
  shortId,
  subscriptionStatusMeta,
  type AdminSubscriptionListItem,
  type Paged,
} from "@/lib/admin-api";

const PAGE_SIZE = 20;

const STATUS_OPTIONS = [
  { value: "", label: "Todos os status" },
  { value: "active", label: "Ativa" },
  { value: "trialing", label: "Em trial" },
  { value: "pastdue", label: "Em atraso" },
  { value: "paused", label: "Pausada" },
  { value: "canceled", label: "Cancelada" },
  { value: "expired", label: "Expirada" },
];

interface SubscriptionSummary {
  active: number | null;
  trialing: number | null;
  pastdue: number | null;
  mrrCents: number | null;
}

function settledTotal(
  result: PromiseSettledResult<Paged<AdminSubscriptionListItem>>
): number | null {
  return result.status === "fulfilled" ? result.value.total : null;
}

export default function AdminAssinaturasPage() {
  const [status, setStatus] = React.useState("");
  const [page, setPage] = useFilteredPage(status);

  const summary = useAdminData<SubscriptionSummary>(async () => {
    const [activeRes, trialRes, pastRes, overviewRes] = await Promise.allSettled([
      listAdminSubscriptions({ status: "active", page: 1, pageSize: 1 }),
      listAdminSubscriptions({ status: "trialing", page: 1, pageSize: 1 }),
      listAdminSubscriptions({ status: "pastdue", page: 1, pageSize: 1 }),
      getAdminOverview(),
    ]);
    return {
      active: settledTotal(activeRes),
      trialing: settledTotal(trialRes),
      pastdue: settledTotal(pastRes),
      mrrCents: overviewRes.status === "fulfilled" ? overviewRes.value.mrrCents : null,
    };
  }, []);

  const list = useAdminData(
    () =>
      listAdminSubscriptions({
        status: status || undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
    [status, page]
  );

  const items = list.data?.items ?? [];
  const summaryData = summary.data;
  const summaryLoading = summary.loading && !summaryData;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Assinaturas"
        subtitle="Assinaturas ativas, trials e inadimplência por empresa e plano."
        actions={
          <Link href="/admin/planos" className={buttonClasses("secondary")}>
            Ver planos
          </Link>
        }
      />

      <section
        aria-label="Indicadores de assinaturas"
        className="grid gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Assinaturas ativas"
          value={summaryData?.active == null ? "—" : formatNumber(summaryData.active)}
          hint="contratos em vigência"
          tone="success"
          loading={summaryLoading}
        />
        <KpiCard
          label="Em trial"
          value={summaryData?.trialing == null ? "—" : formatNumber(summaryData.trialing)}
          hint="período de teste"
          tone="info"
          loading={summaryLoading}
        />
        <KpiCard
          label="Em atraso"
          value={summaryData?.pastdue == null ? "—" : formatNumber(summaryData.pastdue)}
          hint="pagamentos pendentes"
          tone={summaryData?.pastdue && summaryData.pastdue > 0 ? "danger" : "default"}
          loading={summaryLoading}
        />
        <KpiCard
          label="MRR"
          value={summaryData?.mrrCents == null ? "—" : formatBRL(summaryData.mrrCents)}
          hint="receita recorrente mensal"
          loading={summaryLoading}
        />
      </section>

      <FilterBar>
        <SelectField
          label="Status da assinatura"
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS}
        />
      </FilterBar>

      {list.loading && !list.data ? (
        <TableSkeleton rows={6} cols={6} />
      ) : list.error && !list.data ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhuma assinatura encontrada"
          description={
            status
              ? "Não há assinaturas com o status selecionado."
              : "Ainda não há assinaturas registradas na plataforma."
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
        <>
          {list.error && (
            <InfoBanner tone="warning">
              Não foi possível atualizar a lista: {list.error}
            </InfoBanner>
          )}
          <div className={list.refreshing ? "opacity-60 transition-opacity" : undefined}>
            <TableWrap minWidth={980} label="Lista de assinaturas">
              <thead>
                <tr>
                  <Th>Empresa</Th>
                  <Th>Plano</Th>
                  <Th>Status</Th>
                  <Th className="text-right">MRR</Th>
                  <Th>Período atual até</Th>
                  <Th>Criada em</Th>
                  <Th>Ação</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((subscription) => (
                  <tr
                    key={subscription.id}
                    className="transition-colors hover:bg-dark-surface-container/40"
                  >
                    <Td>
                      <Link
                        href={`/admin/empresas/${subscription.companyId}`}
                        className="font-label text-label-md text-dark-on-surface hover:text-dark-primary hover:underline"
                      >
                        {subscription.companyName || shortId(subscription.companyId)}
                      </Link>
                    </Td>
                    <Td>
                      <div className="flex flex-col gap-0.5">
                        <span>{subscription.planName || "—"}</span>
                        {subscription.planCode && (
                          <span className="font-mono text-body-sm text-dark-on-surface-variant">
                            {subscription.planCode}
                          </span>
                        )}
                      </div>
                    </Td>
                    <Td>
                      <StatusBadge meta={subscriptionStatusMeta(subscription.status)} />
                    </Td>
                    <Td className="whitespace-nowrap text-right tabular-nums">
                      {formatBRL(subscription.mrrCents)}
                    </Td>
                    <Td className="whitespace-nowrap">
                      {subscription.currentPeriodEnd
                        ? formatDate(subscription.currentPeriodEnd)
                        : "—"}
                    </Td>
                    <Td className="whitespace-nowrap">{formatDate(subscription.createdAt)}</Td>
                    <Td>
                      <Link
                        href={`/admin/empresas/${subscription.companyId}`}
                        className={buttonClasses("secondary")}
                      >
                        Abrir empresa
                      </Link>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          </div>
          <Pagination
            page={list.data?.page ?? page}
            pageSize={list.data?.pageSize ?? PAGE_SIZE}
            total={list.data?.total ?? 0}
            onPageChange={setPage}
            loading={list.refreshing}
          />
        </>
      )}
    </div>
  );
}
