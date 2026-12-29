"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AdminButton,
  AdminPageHeader,
  EmptyState,
  ErrorState,
  FilterBar,
  InfoBanner,
  KpiCard,
  Pagination,
  SearchField,
  SelectField,
  StatusBadge,
  TableSkeleton,
  TableWrap,
  Td,
  Th,
  buttonClasses,
  downloadCsv,
} from "@/components/admin/admin-ui";
import { useAdminData, useDebouncedValue, useFilteredPage } from "@/components/admin/hooks";
import {
  companyStatusMeta,
  formatBRL,
  formatDate,
  formatNumber,
  getAdminOverview,
  listAdminCompanies,
  shortId,
  subscriptionStatusMeta,
  titleCaseKey,
  type ListCompaniesParams,
} from "@/lib/admin-api";

const PAGE_SIZE = 20;

const PLAN_OPTIONS = [
  { value: "", label: "Todos os planos" },
  { value: "starter", label: "Starter" },
  { value: "growth", label: "Growth" },
  { value: "scale", label: "Scale" },
  { value: "enterprise", label: "Enterprise" },
  { value: "trial", label: "Trial" },
];

const STATUS_OPTIONS = [
  { value: "", label: "Todos os status" },
  { value: "active", label: "Ativa" },
  { value: "pendingverification", label: "Pendente de verificação" },
  { value: "suspended", label: "Suspensa" },
];

export default function AdminEmpresasPage() {
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [status, setStatus] = React.useState("");
  const [planCode, setPlanCode] = React.useState("");
  const filterKey = `${debouncedSearch}|${status}|${planCode}`;
  const [page, setPage] = useFilteredPage(filterKey);

  const overview = useAdminData(() => getAdminOverview().catch(() => null), []);

  const [summary, setSummary] = React.useState<{
    suspended: number | null;
    delinquent: number | null;
  }>({ suspended: null, delinquent: null });

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const [suspendedRes, delinquentRes, overdueRes] = await Promise.allSettled([
        listAdminCompanies({ status: "suspended", page: 1, pageSize: 1 }),
        listAdminCompanies({ status: "delinquent", page: 1, pageSize: 1 }),
        listAdminCompanies({ status: "overdue", page: 1, pageSize: 1 }),
      ]);
      if (cancelled) return;
      const suspended = suspendedRes.status === "fulfilled" ? suspendedRes.value.total : null;
      const d1 = delinquentRes.status === "fulfilled" ? delinquentRes.value : null;
      const d2 = overdueRes.status === "fulfilled" ? overdueRes.value : null;
      let delinquent: number | null = null;
      if (d1 && d1.total > 0) delinquent = d1.total;
      else if (d2 && d2.total > 0) delinquent = d2.total;
      else if (d1 || d2) delinquent = 0;
      setSummary({ suspended, delinquent });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const params: ListCompaniesParams = {
    q: debouncedSearch.trim() || undefined,
    status: status || undefined,
    planCode: planCode || undefined,
    page,
    pageSize: PAGE_SIZE,
  };

  const list = useAdminData(
    () => listAdminCompanies(params),
    [debouncedSearch, status, planCode, page]
  );

  const hasFilters = Boolean(search.trim() || status || planCode);

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setPlanCode("");
    setPage(1);
  };

  const handleExport = () => {
    const items = list.data?.items ?? [];
    if (items.length === 0) {
      toast.info("Nada para exportar nesta página.");
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(
      `empresas-hirebridge-${stamp}.csv`,
      [
        "Empresa",
        "Razão social",
        "CNPJ",
        "Plano",
        "Status assinatura",
        "Status",
        "Vagas ativas",
        "MRR (R$)",
        "Candidaturas",
        "Membros",
        "Criada em",
      ],
      items.map((company) => [
        company.tradeName || company.legalName,
        company.legalName,
        company.cnpj,
        company.planName || company.planCode,
        subscriptionStatusMeta(company.subscriptionStatus).label,
        companyStatusMeta(company.status).label,
        company.activeJobs,
        (company.mrrCents / 100).toFixed(2).replace(".", ","),
        company.applicationsCount,
        company.membersCount,
        formatDate(company.createdAt),
      ])
    );
    toast.success("CSV exportado com os registros da página atual.");
  };

  const items = list.data?.items ?? [];
  const overviewData = overview.data;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Empresas"
        subtitle="Contas da plataforma, planos, assinaturas e situação financeira."
      />

      <section
        aria-label="Indicadores de empresas"
        className="grid gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Empresas ativas"
          value={overviewData ? formatNumber(overviewData.activeCompanies) : "—"}
          hint="contas ativas na plataforma"
          loading={overview.loading}
        />
        <KpiCard
          label="Em trial"
          value={overviewData ? formatNumber(overviewData.trialCompanies) : "—"}
          hint="período de teste em andamento"
          loading={overview.loading}
        />
        <KpiCard
          label="Inadimplentes"
          value={summary.delinquent === null ? "—" : formatNumber(summary.delinquent)}
          hint="cobranças em atraso"
          tone={summary.delinquent && summary.delinquent > 0 ? "warning" : "default"}
        />
        <KpiCard
          label="Suspensas"
          value={summary.suspended === null ? "—" : formatNumber(summary.suspended)}
          hint="bloqueio financeiro ou risco"
          tone={summary.suspended && summary.suspended > 0 ? "danger" : "default"}
        />
      </section>

      <FilterBar
        actions={
          <>
            {hasFilters && (
              <AdminButton variant="ghost" onClick={clearFilters}>
                Limpar filtros
              </AdminButton>
            )}
            <AdminButton
              variant="secondary"
              onClick={handleExport}
              disabled={items.length === 0}
            >
              Exportar CSV
            </AdminButton>
          </>
        }
      >
        <SearchField
          value={search}
          onChange={setSearch}
          label="Buscar empresas"
          placeholder="Buscar por nome, CNPJ ou slug..."
        />
        <SelectField
          label="Plano"
          value={planCode}
          onChange={setPlanCode}
          options={PLAN_OPTIONS}
        />
        <SelectField
          label="Status"
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS}
        />
      </FilterBar>

      {list.loading && !list.data ? (
        <TableSkeleton rows={6} cols={7} />
      ) : list.error && !list.data ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhuma empresa encontrada"
          description={
            hasFilters
              ? "Ajuste os filtros ou limpe a busca para ver outras empresas."
              : "Ainda não há empresas cadastradas na plataforma."
          }
          action={
            hasFilters ? (
              <AdminButton variant="secondary" onClick={clearFilters}>
                Limpar filtros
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
            <TableWrap minWidth={960} label="Lista de empresas">
              <thead>
                <tr>
                  <Th>Empresa</Th>
                  <Th>CNPJ</Th>
                  <Th>Plano</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Vagas ativas</Th>
                  <Th className="text-right">MRR</Th>
                  <Th>Ação</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((company) => (
                  <tr
                    key={company.id}
                    className="transition-colors hover:bg-dark-surface-container/40"
                  >
                    <Td>
                      <div className="flex flex-col gap-0.5">
                        <Link
                          href={`/admin/empresas/${company.id}`}
                          className="font-label text-label-md text-dark-on-surface hover:text-dark-primary hover:underline"
                        >
                          {company.tradeName || company.legalName || shortId(company.id)}
                        </Link>
                        <span className="font-mono text-body-sm text-dark-on-surface-variant">
                          /{company.slug || shortId(company.id)}
                        </span>
                      </div>
                    </Td>
                    <Td className="whitespace-nowrap font-mono text-body-sm">
                      {company.cnpj || "—"}
                    </Td>
                    <Td>
                      <div className="flex flex-col gap-0.5">
                        <span>
                          {company.planName || (company.planCode ? titleCaseKey(company.planCode) : "—")}
                        </span>
                        {company.planCode && (
                          <span className="font-mono text-body-sm text-dark-on-surface-variant">
                            {company.planCode}
                          </span>
                        )}
                      </div>
                    </Td>
                    <Td>
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge meta={companyStatusMeta(company.status)} />
                        {company.subscriptionStatus && (
                          <span className="font-body text-body-sm text-dark-on-surface-variant">
                            Assinatura: {subscriptionStatusMeta(company.subscriptionStatus).label}
                          </span>
                        )}
                      </div>
                    </Td>
                    <Td className="text-right tabular-nums">{formatNumber(company.activeJobs)}</Td>
                    <Td className="whitespace-nowrap text-right tabular-nums">
                      {formatBRL(company.mrrCents)}
                    </Td>
                    <Td>
                      <Link
                        href={`/admin/empresas/${company.id}`}
                        className={buttonClasses("secondary")}
                      >
                        Inspecionar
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
