"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  AdminButton,
  AdminPageHeader,
  EmptyState,
  ErrorState,
  FilterBar,
  InfoBanner,
  KpiCard,
  PageSkeleton,
  Pagination,
  SearchField,
  SelectField,
  StatusBadge,
  TableSkeleton,
  TableWrap,
  Td,
  Th,
  buttonClasses,
} from "@/components/admin/admin-ui";
import {
  getErrorMessage,
  useAdminData,
  useDebouncedValue,
  useFilteredPage,
} from "@/components/admin/hooks";
import {
  contractTypeLabel,
  formatDate,
  formatNumber,
  getAdminOverview,
  isUuid,
  jobStatusMeta,
  listAdminCompanies,
  listAdminJobs,
  moderateAdminJob,
  seniorityLabel,
  shortId,
  workModelLabel,
  type AdminJobListItem,
  type AdminJobModerationAction,
  type ListJobsParams,
} from "@/lib/admin-api";

const PAGE_SIZE = 20;

const STATUS_OPTIONS = [
  { value: "", label: "Todos os status" },
  { value: "published", label: "Publicada" },
  { value: "paused", label: "Pausada" },
  { value: "closed", label: "Encerrada" },
  { value: "draft", label: "Rascunho" },
  { value: "archived", label: "Arquivada" },
];

function quickActionFor(status: string): {
  action: AdminJobModerationAction;
  label: string;
  successMessage: string;
} | null {
  switch (status.trim().toLowerCase()) {
    case "published":
      return { action: "pause", label: "Pausar", successMessage: "Vaga pausada." };
    case "paused":
      return { action: "republish", label: "Republicar", successMessage: "Vaga republicada." };
    default:
      return null;
  }
}

export default function AdminVagasPage() {
  return (
    <React.Suspense fallback={<PageSkeleton cards={4} />}>
      <AdminVagasContent />
    </React.Suspense>
  );
}

function AdminVagasContent() {
  const searchParams = useSearchParams();
  const companyIdParam = (searchParams.get("companyId") ?? "").trim();
  const initialCompanyId = isUuid(companyIdParam) ? companyIdParam : "";

  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [status, setStatus] = React.useState("");
  // Estado derivado do parâmetro da URL: se a URL mudar, o filtro acompanha sem efeito.
  const [companyState, setCompanyState] = React.useState<{ param: string; value: string }>({
    param: initialCompanyId,
    value: initialCompanyId,
  });
  const companyId =
    companyState.param === initialCompanyId ? companyState.value : initialCompanyId;
  const setCompanyId = React.useCallback(
    (value: string) => setCompanyState({ param: initialCompanyId, value }),
    [initialCompanyId]
  );
  const filterKey = `${debouncedSearch}|${status}|${companyId}`;
  const [page, setPage] = useFilteredPage(filterKey);

  const overview = useAdminData(() => getAdminOverview().catch(() => null), []);
  const companies = useAdminData(
    () => listAdminCompanies({ page: 1, pageSize: 100 }).catch(() => null),
    []
  );

  const params: ListJobsParams = {
    q: debouncedSearch.trim() || undefined,
    status: status || undefined,
    companyId: companyId || undefined,
    page,
    pageSize: PAGE_SIZE,
  };

  const list = useAdminData(
    () => listAdminJobs(params),
    [debouncedSearch, status, companyId, page]
  );

  const [actingId, setActingId] = React.useState<string | null>(null);

  const handleQuickModerate = async (job: AdminJobListItem) => {
    const quick = quickActionFor(job.status);
    if (!quick) return;
    setActingId(job.id);
    try {
      await moderateAdminJob(job.id, { action: quick.action });
      toast.success(`${quick.successMessage} ${job.title ? `(${job.title})` : ""}`.trim());
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setActingId(null);
    }
  };

  const companyOptions = React.useMemo(() => {
    const options = [{ value: "", label: "Todas as empresas" }];
    const companyItems = companies.data?.items ?? [];
    for (const company of companyItems) {
      options.push({
        value: company.id,
        label: company.tradeName || company.legalName || shortId(company.id),
      });
    }
    if (companyId && !companyItems.some((company) => company.id === companyId)) {
      options.push({ value: companyId, label: `Empresa ${shortId(companyId)}` });
    }
    return options;
  }, [companies.data, companyId]);

  const hasFilters = Boolean(search.trim() || status || companyId);

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setCompanyId("");
    setPage(1);
  };

  const items = list.data?.items ?? [];
  const overviewData = overview.data;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Vagas globais"
        subtitle="Todas as vagas publicadas na plataforma, com moderação e acompanhamento de candidaturas."
      />

      <section
        aria-label="Indicadores de vagas"
        className="grid gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Vagas publicadas"
          value={overviewData ? formatNumber(overviewData.publishedJobs) : "—"}
          hint="ativas na plataforma"
          loading={overview.loading}
        />
        <KpiCard
          label="Candidaturas (30 dias)"
          value={overviewData ? formatNumber(overviewData.applications30d) : "—"}
          hint="recebidas no período"
          loading={overview.loading}
        />
        <KpiCard
          label="Contratações (30 dias)"
          value={overviewData ? formatNumber(overviewData.hires30d) : "—"}
          hint="candidaturas contratadas"
          loading={overview.loading}
        />
        <KpiCard
          label="Denúncias abertas"
          value={overviewData ? formatNumber(overviewData.moderation.open) : "—"}
          hint={
            overviewData
              ? `${formatNumber(overviewData.moderation.resolved30d)} resolvidas em 30 dias`
              : "fila de moderação"
          }
          tone={overviewData && overviewData.moderation.open > 0 ? "warning" : "default"}
          loading={overview.loading}
        />
      </section>

      <FilterBar
        actions={
          hasFilters ? (
            <AdminButton variant="ghost" onClick={clearFilters}>
              Limpar filtros
            </AdminButton>
          ) : undefined
        }
      >
        <SearchField
          value={search}
          onChange={setSearch}
          label="Buscar vagas"
          placeholder="Buscar por título, empresa ou ID..."
        />
        <SelectField label="Status" value={status} onChange={setStatus} options={STATUS_OPTIONS} />
        <SelectField
          label="Empresa"
          value={companyId}
          onChange={setCompanyId}
          options={companyOptions}
          disabled={companies.loading && !companies.data}
        />
      </FilterBar>

      {list.loading && !list.data ? (
        <TableSkeleton rows={6} cols={7} />
      ) : list.error && !list.data ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhuma vaga encontrada"
          description={
            hasFilters
              ? "Ajuste os filtros ou limpe a busca para ver outras vagas."
              : "Ainda não há vagas cadastradas na plataforma."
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
            <TableWrap minWidth={1080} label="Lista de vagas">
              <thead>
                <tr>
                  <Th>Vaga</Th>
                  <Th>Empresa</Th>
                  <Th>Status</Th>
                  <Th>Modelo</Th>
                  <Th className="text-right">Candidaturas</Th>
                  <Th>Publicada em</Th>
                  <Th>Ações</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((job) => {
                  const quick = quickActionFor(job.status);
                  return (
                    <tr
                      key={job.id}
                      className="transition-colors hover:bg-dark-surface-container/40"
                    >
                      <Td>
                        <div className="flex flex-col gap-0.5">
                          <Link
                            href={`/admin/vagas/${job.id}`}
                            className="font-label text-label-md text-dark-on-surface hover:text-dark-primary hover:underline"
                          >
                            {job.title || "Vaga sem título"}
                          </Link>
                          <span className="font-mono text-body-sm text-dark-on-surface-variant">
                            {shortId(job.id)} · {contractTypeLabel(job.contractType)}
                          </span>
                        </div>
                      </Td>
                      <Td>
                        <Link
                          href={`/admin/empresas/${job.companyId}`}
                          className="font-label text-label-md text-dark-on-surface hover:text-dark-primary hover:underline"
                        >
                          {job.companyName || shortId(job.companyId)}
                        </Link>
                      </Td>
                      <Td>
                        <StatusBadge meta={jobStatusMeta(job.status)} />
                      </Td>
                      <Td>
                        <div className="flex flex-col gap-0.5">
                          <span>{workModelLabel(job.workModel)}</span>
                          <span className="font-body text-body-sm text-dark-on-surface-variant">
                            {seniorityLabel(job.seniority)}
                          </span>
                        </div>
                      </Td>
                      <Td className="text-right tabular-nums">
                        {formatNumber(job.applicationsCount)}
                      </Td>
                      <Td className="whitespace-nowrap">
                        {job.publishedAt ? formatDate(job.publishedAt) : "—"}
                      </Td>
                      <Td>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/admin/vagas/${job.id}`}
                            className={buttonClasses("secondary")}
                          >
                            Moderar
                          </Link>
                          {quick && (
                            <AdminButton
                              variant="subtle"
                              loading={actingId === job.id}
                              disabled={actingId !== null && actingId !== job.id}
                              onClick={() => void handleQuickModerate(job)}
                            >
                              {quick.label}
                            </AdminButton>
                          )}
                        </div>
                      </Td>
                    </tr>
                  );
                })}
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
