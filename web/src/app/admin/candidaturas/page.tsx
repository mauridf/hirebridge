"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AdminButton,
  AdminPageHeader,
  EmptyState,
  ErrorState,
  FilterBar,
  InfoBanner,
  PageSkeleton,
  Pagination,
  SelectField,
  StatusBadge,
  TableSkeleton,
  TableWrap,
  Td,
  Th,
  adminInputClasses,
} from "@/components/admin/admin-ui";
import { useAdminData, useDebouncedValue, useFilteredPage } from "@/components/admin/hooks";
import {
  applicationStatusMeta,
  formatDate,
  formatRelative,
  isUuid,
  listAdminApplications,
  listAdminCompanies,
  shortId,
  type AdminTone,
  type ListApplicationsParams,
} from "@/lib/admin-api";

const PAGE_SIZE = 20;

const STATUS_OPTIONS = [
  { value: "", label: "Todos os status" },
  { value: "received", label: "Recebida" },
  { value: "screening", label: "Em triagem" },
  { value: "interview", label: "Em entrevista" },
  { value: "offer", label: "Proposta" },
  { value: "hired", label: "Contratada" },
  { value: "rejected", label: "Rejeitada" },
  { value: "withdrawn", label: "Desistência" },
  { value: "talentpool", label: "Banco de talentos" },
];

function matchScoreInfo(score: number | null): { label: string; tone: AdminTone } {
  if (score === null || !Number.isFinite(score)) return { label: "—", tone: "neutral" };
  const pct = score > 0 && score <= 1 ? score * 100 : score;
  const rounded = Math.round(pct);
  const tone: AdminTone = rounded >= 70 ? "success" : rounded >= 40 ? "warning" : "neutral";
  return { label: `${rounded}%`, tone };
}

export default function AdminCandidaturasPage() {
  return (
    <React.Suspense fallback={<PageSkeleton cards={0} />}>
      <AdminCandidaturasContent />
    </React.Suspense>
  );
}

function AdminCandidaturasContent() {
  const searchParams = useSearchParams();
  const companyIdParam = (searchParams.get("companyId") ?? "").trim();
  const jobIdParam = (searchParams.get("jobId") ?? "").trim();
  const initialCompanyId = isUuid(companyIdParam) ? companyIdParam : "";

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
  const [jobIdInput, setJobIdInput] = React.useState(jobIdParam);

  const debouncedJobId = useDebouncedValue(jobIdInput.trim(), 400);
  const validJobId = isUuid(debouncedJobId) ? debouncedJobId : undefined;
  const jobIdInvalid = debouncedJobId.length > 0 && !isUuid(debouncedJobId);

  const filterKey = `${status}|${companyId}|${validJobId ?? ""}|${jobIdInvalid ? "invalid" : "ok"}`;
  const [page, setPage] = useFilteredPage(filterKey);

  const companies = useAdminData(
    () => listAdminCompanies({ page: 1, pageSize: 100 }).catch(() => null),
    []
  );

  const params: ListApplicationsParams = {
    status: status || undefined,
    companyId: companyId || undefined,
    jobId: validJobId,
    page,
    pageSize: PAGE_SIZE,
  };

  const list = useAdminData(
    () => (jobIdInvalid ? Promise.resolve({ items: [], page: 1, pageSize: PAGE_SIZE, total: 0 }) : listAdminApplications(params)),
    [status, companyId, validJobId, jobIdInvalid, page]
  );

  const companyOptions = React.useMemo(() => {
    const options = [{ value: "", label: "Todas as empresas" }];
    const items = companies.data?.items ?? [];
    for (const company of items) {
      options.push({
        value: company.id,
        label: company.tradeName || company.legalName || shortId(company.id),
      });
    }
    if (companyId && !items.some((company) => company.id === companyId)) {
      options.push({ value: companyId, label: `Empresa ${shortId(companyId)}` });
    }
    return options;
  }, [companies.data, companyId]);

  const hasFilters = Boolean(status || companyId || jobIdInput.trim());

  const clearFilters = () => {
    setStatus("");
    setCompanyId("");
    setJobIdInput("");
    setPage(1);
  };

  const items = list.error && !list.data ? [] : (list.data?.items ?? []);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Candidaturas globais"
        subtitle="Todas as candidaturas da plataforma, com vaga, empresa, etapa do funil e match."
      />

      <FilterBar
        actions={
          hasFilters ? (
            <AdminButton variant="ghost" onClick={clearFilters}>
              Limpar filtros
            </AdminButton>
          ) : undefined
        }
      >
        <SelectField
          label="Status"
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS}
        />
        <SelectField
          label="Empresa"
          value={companyId}
          onChange={setCompanyId}
          options={companyOptions}
          disabled={companies.loading && !companies.data}
        />
        <div className="flex min-w-[220px] flex-1 flex-col gap-1">
          <label
            htmlFor="applications-job-id"
            className="font-label text-label-sm text-dark-on-surface-variant"
          >
            ID da vaga (opcional)
          </label>
          <input
            id="applications-job-id"
            type="text"
            value={jobIdInput}
            onChange={(event) => setJobIdInput(event.target.value)}
            placeholder="UUID da vaga"
            className={adminInputClasses}
            aria-invalid={jobIdInvalid || undefined}
            aria-describedby={jobIdInvalid ? "applications-job-id-error" : undefined}
          />
          {jobIdInvalid && (
            <p
              id="applications-job-id-error"
              role="alert"
              className="font-body text-body-sm text-rose-300"
            >
              Informe um UUID válido.
            </p>
          )}
        </div>
      </FilterBar>

      {list.loading && !list.data && !jobIdInvalid ? (
        <TableSkeleton rows={6} cols={7} />
      ) : list.error && !list.data ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : jobIdInvalid ? (
        <EmptyState
          title="ID da vaga inválido"
          description="O filtro por vaga espera um UUID válido. Corrija o valor ou limpe os filtros."
          action={
            <AdminButton variant="secondary" onClick={clearFilters}>
              Limpar filtros
            </AdminButton>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhuma candidatura encontrada"
          description={
            hasFilters
              ? "Ajuste os filtros ou limpe a busca para ver outras candidaturas."
              : "Ainda não há candidaturas registradas na plataforma."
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
            <TableWrap minWidth={1160} label="Lista de candidaturas">
              <thead>
                <tr>
                  <Th>Candidato</Th>
                  <Th>Vaga</Th>
                  <Th>Empresa</Th>
                  <Th>Etapa</Th>
                  <Th className="text-right">Match</Th>
                  <Th>Status</Th>
                  <Th>Data</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((application) => {
                  const match = matchScoreInfo(application.matchScore);
                  return (
                    <tr
                      key={application.id}
                      className="transition-colors hover:bg-dark-surface-container/40"
                    >
                      <Td>
                        <div className="flex flex-col gap-0.5">
                          <span className="font-label text-label-md text-dark-on-surface">
                            {application.candidateName || "Candidato(a)"}
                          </span>
                          <span className="font-body text-body-sm text-dark-on-surface-variant">
                            {application.candidateEmail || "—"}
                          </span>
                        </div>
                      </Td>
                      <Td>
                        <Link
                          href={`/admin/vagas/${application.jobId}`}
                          className="font-label text-label-md text-dark-on-surface hover:text-dark-primary hover:underline"
                        >
                          {application.jobTitle || shortId(application.jobId)}
                        </Link>
                        <p className="font-mono text-body-sm text-dark-on-surface-variant">
                          {shortId(application.jobId)}
                        </p>
                      </Td>
                      <Td>
                        <Link
                          href={`/admin/empresas/${application.companyId}`}
                          className="font-label text-label-md text-dark-on-surface hover:text-dark-primary hover:underline"
                        >
                          {application.companyName || shortId(application.companyId)}
                        </Link>
                      </Td>
                      <Td>{application.stageName || "—"}</Td>
                      <Td className="text-right">
                        <span
                          className={
                            match.tone === "success"
                              ? "font-label text-label-md tabular-nums text-emerald-300"
                              : match.tone === "warning"
                                ? "font-label text-label-md tabular-nums text-amber-300"
                                : "font-label text-label-md tabular-nums text-dark-on-surface-variant"
                          }
                        >
                          {match.label}
                        </span>
                      </Td>
                      <Td>
                        <StatusBadge meta={applicationStatusMeta(application.status)} />
                      </Td>
                      <Td className="whitespace-nowrap">
                        <span className="block">{formatDate(application.createdAt)}</span>
                        <span className="block font-body text-body-sm text-dark-on-surface-variant">
                          Atualizada {formatRelative(application.updatedAt)}
                        </span>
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
