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
import { useAuth } from "@/components/providers/auth-provider";
import {
  formatNumber,
  formatPercent,
  formatRelative,
  initials,
  listAdminUsers,
  roleLabel,
  setAdminUserStatus,
  userStatusMeta,
  type AdminUserListItem,
  type AdminUserStatusAction,
  type ListUsersParams,
  type Paged,
} from "@/lib/admin-api";

const PAGE_SIZE = 20;

const ROLE_OPTIONS = [
  { value: "", label: "Todos os papéis" },
  { value: "candidate", label: "Candidato" },
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "recruiter", label: "Recrutador" },
  { value: "viewer", label: "Visualizador" },
  { value: "superadmin", label: "SuperAdmin" },
];

const STATUS_OPTIONS = [
  { value: "", label: "Todos os status" },
  { value: "active", label: "Ativo" },
  { value: "suspended", label: "Suspenso" },
  { value: "pendingverification", label: "E-mail pendente" },
];

const MFA_OPTIONS = [
  { value: "", label: "Todos" },
  { value: "true", label: "MFA ativo" },
  { value: "false", label: "MFA desativado" },
];

interface UserSummary {
  total: number | null;
  candidates: number | null;
  mfa: number | null;
  suspended: number | null;
}

function settledTotal(result: PromiseSettledResult<Paged<AdminUserListItem>>): number | null {
  return result.status === "fulfilled" ? result.value.total : null;
}

export default function AdminUsuariosPage() {
  const { user: currentUser } = useAuth();
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [role, setRole] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [mfa, setMfa] = React.useState("");
  const filterKey = `${debouncedSearch}|${role}|${status}|${mfa}`;
  const [page, setPage] = useFilteredPage(filterKey);

  const params: ListUsersParams = {
    q: debouncedSearch.trim() || undefined,
    role: role || undefined,
    status: status || undefined,
    mfa: mfa === "" ? undefined : mfa === "true",
    page,
    pageSize: PAGE_SIZE,
  };

  const list = useAdminData(
    () => listAdminUsers(params),
    [debouncedSearch, role, status, mfa, page]
  );

  const [summaryTick, setSummaryTick] = React.useState(0);
  const summary = useAdminData<UserSummary>(async () => {
    const [totalRes, candRes, mfaRes, suspRes] = await Promise.allSettled([
      listAdminUsers({ page: 1, pageSize: 1 }),
      listAdminUsers({ role: "candidate", page: 1, pageSize: 1 }),
      listAdminUsers({ mfa: true, page: 1, pageSize: 1 }),
      listAdminUsers({ status: "suspended", page: 1, pageSize: 1 }),
    ]);
    return {
      total: settledTotal(totalRes),
      candidates: settledTotal(candRes),
      mfa: settledTotal(mfaRes),
      suspended: settledTotal(suspRes),
    };
  }, [summaryTick]);

  const [pending, setPending] = React.useState<{
    user: AdminUserListItem;
    next: AdminUserStatusAction;
  } | null>(null);
  const [actingId, setActingId] = React.useState<string | null>(null);

  const hasFilters = Boolean(search.trim() || role || status || mfa);

  const clearFilters = () => {
    setSearch("");
    setRole("");
    setStatus("");
    setMfa("");
    setPage(1);
  };

  const handleConfirmStatus = async () => {
    if (!pending) return;
    const { user: target, next } = pending;
    setActingId(target.id);
    try {
      await setAdminUserStatus(target.id, next);
      toast.success(
        next === "suspended"
          ? `${target.fullName || target.email} foi suspenso.`
          : `${target.fullName || target.email} foi reativado.`
      );
      setPending(null);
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

  const candidatesShare =
    summaryData && summaryData.total && summaryData.candidates !== null
      ? (summaryData.candidates / summaryData.total) * 100
      : null;
  const mfaShare =
    summaryData && summaryData.total && summaryData.mfa !== null
      ? (summaryData.mfa / summaryData.total) * 100
      : null;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Usuários da plataforma"
        subtitle="Contas de candidatos, empresas e administradores, com status, MFA e vínculos."
      />

      <section
        aria-label="Indicadores de usuários"
        className="grid gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Total de usuários"
          value={summaryData?.total === null || !summaryData ? "—" : formatNumber(summaryData.total)}
          hint="contas cadastradas"
          loading={summaryLoading}
        />
        <KpiCard
          label="Candidatos"
          value={
            summaryData?.candidates === null || !summaryData
              ? "—"
              : formatNumber(summaryData.candidates)
          }
          hint={candidatesShare !== null ? `${formatPercent(candidatesShare)} da base` : "perfis de candidato"}
          loading={summaryLoading}
        />
        <KpiCard
          label="Adoção de MFA"
          value={mfaShare !== null ? formatPercent(mfaShare) : "—"}
          hint={summaryData?.mfa != null ? `${formatNumber(summaryData.mfa)} contas com MFA` : "contas com MFA ativo"}
          loading={summaryLoading}
        />
        <KpiCard
          label="Suspensos"
          value={
            summaryData?.suspended === null || !summaryData
              ? "—"
              : formatNumber(summaryData.suspended)
          }
          hint="contas bloqueadas"
          tone={summaryData?.suspended && summaryData.suspended > 0 ? "danger" : "default"}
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
          label="Buscar usuários"
          placeholder="Buscar por nome ou e-mail..."
        />
        <SelectField label="Papel" value={role} onChange={setRole} options={ROLE_OPTIONS} />
        <SelectField label="Status" value={status} onChange={setStatus} options={STATUS_OPTIONS} />
        <SelectField label="MFA" value={mfa} onChange={setMfa} options={MFA_OPTIONS} />
      </FilterBar>

      {list.loading && !list.data ? (
        <TableSkeleton rows={6} cols={7} />
      ) : list.error && !list.data ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhum usuário encontrado"
          description={
            hasFilters
              ? "Ajuste os filtros ou limpe a busca para ver outras contas."
              : "Ainda não há usuários cadastrados na plataforma."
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
            <TableWrap minWidth={1040} label="Lista de usuários">
              <thead>
                <tr>
                  <Th>Usuário</Th>
                  <Th>E-mail</Th>
                  <Th>Papel / Empresas</Th>
                  <Th>MFA</Th>
                  <Th>Status</Th>
                  <Th>Último acesso</Th>
                  <Th>Ações</Th>
                </tr>
              </thead>
              <tbody>
                {items.map((account) => {
                  const normalizedStatus = account.status.trim().toLowerCase();
                  const isSuspended = normalizedStatus === "suspended";
                  const isSelf = currentUser?.id === account.id;
                  const primaryCompany = account.companies[0];
                  return (
                    <tr
                      key={account.id}
                      className="transition-colors hover:bg-dark-surface-container/40"
                    >
                      <Td>
                        <div className="flex items-center gap-2.5">
                          <span
                            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-dark-surface-container-high font-label text-label-sm text-dark-on-surface"
                            aria-hidden="true"
                          >
                            {initials(account.fullName || account.email)}
                          </span>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/usuarios/${account.id}`}
                              className="font-label text-label-md text-dark-on-surface hover:text-dark-primary hover:underline"
                            >
                              {account.fullName || "Sem nome"}
                            </Link>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                              {account.isSuperAdmin && <Badge tone="teal">SuperAdmin</Badge>}
                              {!account.emailVerified && <Badge tone="warning">E-mail não verificado</Badge>}
                            </div>
                          </div>
                        </div>
                      </Td>
                      <Td className="text-dark-on-surface-variant">{account.email || "—"}</Td>
                      <Td>
                        {account.isSuperAdmin ? (
                          <span className="font-label text-label-md">SuperAdmin</span>
                        ) : primaryCompany ? (
                          <div className="flex flex-col gap-0.5">
                            <span className="font-label text-label-md">
                              {roleLabel(primaryCompany.role)}
                            </span>
                            <span className="font-body text-body-sm text-dark-on-surface-variant">
                              {primaryCompany.name || "—"}
                              {account.companies.length > 1
                                ? ` · +${account.companies.length - 1} empresa(s)`
                                : ""}
                            </span>
                          </div>
                        ) : (
                          <span className="text-dark-on-surface-variant">Sem vínculo</span>
                        )}
                      </Td>
                      <Td>
                        {account.mfaEnabled ? (
                          <Badge tone="success">TOTP ativo</Badge>
                        ) : (
                          <Badge tone="neutral">Desativado</Badge>
                        )}
                      </Td>
                      <Td>
                        <StatusBadge meta={userStatusMeta(account.status)} />
                      </Td>
                      <Td className="whitespace-nowrap" title={account.lastLoginAt ?? undefined}>
                        {formatRelative(account.lastLoginAt)}
                      </Td>
                      <Td>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/admin/usuarios/${account.id}`}
                            className={buttonClasses("secondary")}
                          >
                            Detalhes
                          </Link>
                          {!account.isSuperAdmin && (
                            <AdminButton
                              variant={isSuspended ? "primary" : "danger"}
                              disabled={isSelf || actingId === account.id}
                              loading={actingId === account.id}
                              title={
                                isSelf
                                  ? "Você não pode alterar o status da própria conta."
                                  : undefined
                              }
                              onClick={() =>
                                setPending({
                                  user: account,
                                  next: isSuspended ? "active" : "suspended",
                                })
                              }
                            >
                              {isSuspended ? "Reativar" : "Suspender"}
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

      <ConfirmDialog
        open={pending !== null}
        onClose={() => {
          if (!actingId) setPending(null);
        }}
        onConfirm={() => void handleConfirmStatus()}
        title={pending?.next === "suspended" ? "Suspender usuário" : "Reativar usuário"}
        description={
          pending
            ? pending.next === "suspended"
              ? `Suspender ${pending.user.fullName || pending.user.email}? O usuário perderá o acesso à plataforma até ser reativado.`
              : `Reativar ${pending.user.fullName || pending.user.email}? O usuário voltará a acessar a plataforma.`
            : undefined
        }
        confirmLabel={pending?.next === "suspended" ? "Suspender" : "Reativar"}
        tone={pending?.next === "suspended" ? "danger" : "primary"}
        loading={actingId !== null}
      />
    </div>
  );
}
