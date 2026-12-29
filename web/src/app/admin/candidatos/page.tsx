"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AdminButton,
  AdminPageHeader,
  Badge,
  ConfirmDialog,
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
} from "@/components/admin/admin-ui";
import {
  getErrorMessage,
  useAdminData,
  useDebouncedValue,
  useFilteredPage,
} from "@/components/admin/hooks";
import {
  formatNumber,
  formatRelative,
  initials,
  listAdminUsers,
  setAdminUserStatus,
  userStatusMeta,
  type AdminUserListItem,
  type AdminUserStatusAction,
  type ListUsersParams,
  type Paged,
} from "@/lib/admin-api";

const PAGE_SIZE = 20;

const STATUS_OPTIONS = [
  { value: "", label: "Todos os status" },
  { value: "active", label: "Ativo" },
  { value: "suspended", label: "Suspenso" },
  { value: "pendingverification", label: "E-mail pendente" },
];

interface CandidateSummary {
  total: number | null;
  active: number | null;
  suspended: number | null;
  pending: number | null;
}

function settledTotal(result: PromiseSettledResult<Paged<AdminUserListItem>>): number | null {
  return result.status === "fulfilled" ? result.value.total : null;
}

export default function AdminCandidatosPage() {
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [status, setStatus] = React.useState("");
  const filterKey = `${debouncedSearch}|${status}`;
  const [page, setPage] = useFilteredPage(filterKey);

  const params: ListUsersParams = {
    q: debouncedSearch.trim() || undefined,
    role: "candidate",
    status: status || undefined,
    page,
    pageSize: PAGE_SIZE,
  };

  const list = useAdminData(
    () => listAdminUsers(params),
    [debouncedSearch, status, page]
  );

  const [summaryTick, setSummaryTick] = React.useState(0);
  const summary = useAdminData<CandidateSummary>(async () => {
    const [totalRes, activeRes, suspendedRes, pendingRes] = await Promise.allSettled([
      listAdminUsers({ role: "candidate", page: 1, pageSize: 1 }),
      listAdminUsers({ role: "candidate", status: "active", page: 1, pageSize: 1 }),
      listAdminUsers({ role: "candidate", status: "suspended", page: 1, pageSize: 1 }),
      listAdminUsers({ role: "candidate", status: "pendingverification", page: 1, pageSize: 1 }),
    ]);
    return {
      total: settledTotal(totalRes),
      active: settledTotal(activeRes),
      suspended: settledTotal(suspendedRes),
      pending: settledTotal(pendingRes),
    };
  }, [summaryTick]);

  const [pendingAction, setPendingAction] = React.useState<{
    candidate: AdminUserListItem;
    next: AdminUserStatusAction;
  } | null>(null);
  const [actingId, setActingId] = React.useState<string | null>(null);

  const hasFilters = Boolean(search.trim() || status);

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setPage(1);
  };

  const handleConfirm = async () => {
    if (!pendingAction) return;
    const { candidate, next } = pendingAction;
    setActingId(candidate.id);
    try {
      await setAdminUserStatus(candidate.id, next);
      toast.success(
        next === "suspended"
          ? `${candidate.fullName || candidate.email} foi suspenso.`
          : `${candidate.fullName || candidate.email} foi reativado.`
      );
      setPendingAction(null);
      list.reload();
      setSummaryTick((value) => value + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setActingId(null);
    }
  };

  const items = list.data?.items ?? [];
  const summaryData = summary.data;
  const summaryLoading = summary.loading && !summaryData;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Candidatos globais"
        subtitle="Perfis de candidatos cadastrados na plataforma, com status de conta e acesso."
      />

      <section
        aria-label="Indicadores de candidatos"
        className="grid gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Total de candidatos"
          value={summaryData?.total == null ? "—" : formatNumber(summaryData.total)}
          hint="perfis cadastrados"
          loading={summaryLoading}
        />
        <KpiCard
          label="Ativos"
          value={summaryData?.active == null ? "—" : formatNumber(summaryData.active)}
          hint="contas ativas"
          loading={summaryLoading}
        />
        <KpiCard
          label="Suspensos"
          value={summaryData?.suspended == null ? "—" : formatNumber(summaryData.suspended)}
          hint="contas bloqueadas"
          tone={summaryData?.suspended && summaryData.suspended > 0 ? "danger" : "default"}
          loading={summaryLoading}
        />
        <KpiCard
          label="E-mail pendente"
          value={summaryData?.pending == null ? "—" : formatNumber(summaryData.pending)}
          hint="cadastros aguardando verificação"
          tone={summaryData?.pending && summaryData.pending > 0 ? "warning" : "default"}
          loading={summaryLoading}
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
          label="Buscar candidatos"
          placeholder="Buscar por nome ou e-mail..."
        />
        <SelectField label="Status" value={status} onChange={setStatus} options={STATUS_OPTIONS} />
      </FilterBar>

      {list.loading && !list.data ? (
        <TableSkeleton rows={6} cols={6} />
      ) : list.error && !list.data ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhum candidato encontrado"
          description={
            hasFilters
              ? "Ajuste os filtros ou limpe a busca para ver outros candidatos."
              : "Ainda não há candidatos cadastrados na plataforma."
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
            <TableWrap minWidth={940} label="Lista de candidatos">
              <thead>
                <tr>
                  <Th>Candidato</Th>
                  <Th>E-mail</Th>
                  <Th>Status</Th>
                  <Th>MFA</Th>
                  <Th>Último acesso</Th>
                  <Th>Ações</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((candidate) => {
                  const isSuspended = candidate.status.trim().toLowerCase() === "suspended";
                  return (
                    <tr
                      key={candidate.id}
                      className="transition-colors hover:bg-dark-surface-container/40"
                    >
                      <Td>
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-dark-surface-container-high font-label text-label-sm text-dark-on-surface"
                            aria-hidden="true"
                          >
                            {initials(candidate.fullName || candidate.email)}
                          </span>
                          <Link
                            href={`/admin/usuarios/${candidate.id}`}
                            className="font-label text-label-md text-dark-on-surface hover:text-dark-primary hover:underline"
                          >
                            {candidate.fullName || "Sem nome"}
                          </Link>
                        </div>
                      </Td>
                      <Td className="text-dark-on-surface-variant">{candidate.email || "—"}</Td>
                      <Td>
                        <StatusBadge meta={userStatusMeta(candidate.status)} />
                      </Td>
                      <Td>
                        <Badge tone={candidate.mfaEnabled ? "success" : "neutral"}>
                          {candidate.mfaEnabled ? "TOTP ativo" : "Desativado"}
                        </Badge>
                      </Td>
                      <Td className="whitespace-nowrap" title={candidate.lastLoginAt ?? undefined}>
                        {formatRelative(candidate.lastLoginAt)}
                      </Td>
                      <Td>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/admin/usuarios/${candidate.id}`}
                            className={buttonClasses("secondary")}
                          >
                            Detalhe
                          </Link>
                          <AdminButton
                            variant={isSuspended ? "primary" : "danger"}
                            loading={actingId === candidate.id}
                            disabled={actingId !== null && actingId !== candidate.id}
                            onClick={() =>
                              setPendingAction({
                                candidate,
                                next: isSuspended ? "active" : "suspended",
                              })
                            }
                          >
                            {isSuspended ? "Reativar" : "Suspender"}
                          </AdminButton>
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

      <ConfirmDialog
        open={pendingAction !== null}
        onClose={() => {
          if (!actingId) setPendingAction(null);
        }}
        onConfirm={() => void handleConfirm()}
        title={pendingAction?.next === "suspended" ? "Suspender candidato" : "Reativar candidato"}
        description={
          pendingAction
            ? pendingAction.next === "suspended"
              ? `Suspender ${pendingAction.candidate.fullName || pendingAction.candidate.email}? O candidato perderá o acesso à conta até ser reativado.`
              : `Reativar ${pendingAction.candidate.fullName || pendingAction.candidate.email}? O candidato voltará a acessar a conta.`
            : undefined
        }
        confirmLabel={pendingAction?.next === "suspended" ? "Suspender" : "Reativar"}
        tone={pendingAction?.next === "suspended" ? "danger" : "primary"}
        loading={actingId !== null}
      />
    </div>
  );
}
