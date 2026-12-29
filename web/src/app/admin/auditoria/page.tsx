"use client";

import * as React from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import {
  AdminButton,
  AdminPageHeader,
  EmptyState,
  ErrorState,
  FilterBar,
  InfoBanner,
  JsonBlock,
  Pagination,
  TableSkeleton,
  TableWrap,
  Td,
  Th,
  adminInputClasses,
  downloadJsonl,
} from "@/components/admin/admin-ui";
import { useAdminData, useDebouncedValue, useFilteredPage } from "@/components/admin/hooks";
import {
  formatDateTime,
  isUuid,
  listAdminAudit,
  shortId,
  type AdminAuditLog,
  type ListAuditParams,
} from "@/lib/admin-api";

const PAGE_SIZE = 25;

const ENTITY_TYPE_SUGGESTIONS = [
  "company",
  "user",
  "job",
  "application",
  "plan",
  "subscription",
  "invoice",
  "moderation_case",
  "lgpd_request",
  "feature_flag",
  "platform_setting",
  "auth",
  "resume",
];

export default function AdminAuditoriaPage() {
  const [entityType, setEntityType] = React.useState("");
  const [companyId, setCompanyId] = React.useState("");
  const [actorUserId, setActorUserId] = React.useState("");
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  const debouncedEntityType = useDebouncedValue(entityType.trim(), 350);
  const debouncedCompanyId = useDebouncedValue(companyId.trim(), 400);
  const debouncedActorUserId = useDebouncedValue(actorUserId.trim(), 400);

  const companyIdInvalid = debouncedCompanyId.length > 0 && !isUuid(debouncedCompanyId);
  const actorIdInvalid = debouncedActorUserId.length > 0 && !isUuid(debouncedActorUserId);
  const filtersInvalid = companyIdInvalid || actorIdInvalid;

  const filterKey = `${debouncedEntityType}|${debouncedCompanyId}|${debouncedActorUserId}`;
  const [page, setPage] = useFilteredPage(filterKey);

  const params: ListAuditParams = {
    entityType: debouncedEntityType || undefined,
    companyId: isUuid(debouncedCompanyId) ? debouncedCompanyId : undefined,
    actorUserId: isUuid(debouncedActorUserId) ? debouncedActorUserId : undefined,
    page,
    pageSize: PAGE_SIZE,
  };

  const list = useAdminData(
    () =>
      filtersInvalid
        ? Promise.resolve({ items: [], page: 1, pageSize: PAGE_SIZE, total: 0 })
        : listAdminAudit(params),
    [
      debouncedEntityType,
      debouncedCompanyId,
      debouncedActorUserId,
      filtersInvalid,
      page,
    ]
  );

  const hasFilters = Boolean(entityType.trim() || companyId.trim() || actorUserId.trim());

  const clearFilters = () => {
    setEntityType("");
    setCompanyId("");
    setActorUserId("");
    setPage(1);
  };

  const items = filtersInvalid ? [] : (list.data?.items ?? []);

  const handleExport = () => {
    if (items.length === 0) {
      toast.info("Nada para exportar nesta página.");
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    downloadJsonl(`auditoria-hirebridge-${stamp}.jsonl`, items);
    toast.success("Eventos da página exportados em JSONL.");
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Log de auditoria"
        subtitle="Registro imutável de ações administrativas e de plataforma · retenção de 5 anos."
        actions={
          <>
            <AdminButton variant="ghost" onClick={list.reload} loading={list.refreshing}>
              Atualizar
            </AdminButton>
            <AdminButton variant="secondary" onClick={handleExport} disabled={items.length === 0}>
              Exportar JSONL
            </AdminButton>
          </>
        }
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
        <div className="flex min-w-[190px] flex-1 flex-col gap-1">
          <label
            htmlFor="audit-entity-type"
            className="font-label text-label-sm text-dark-on-surface-variant"
          >
            Tipo de entidade
          </label>
          <input
            id="audit-entity-type"
            type="text"
            list="audit-entity-types"
            value={entityType}
            onChange={(event) => setEntityType(event.target.value)}
            placeholder="ex.: company, user, job"
            className={adminInputClasses}
          />
          <datalist id="audit-entity-types">
            {ENTITY_TYPE_SUGGESTIONS.map((suggestion) => (
              <option key={suggestion} value={suggestion} />
            ))}
          </datalist>
        </div>
        <div className="flex min-w-[240px] flex-1 flex-col gap-1">
          <label
            htmlFor="audit-company-id"
            className="font-label text-label-sm text-dark-on-surface-variant"
          >
            ID da empresa
          </label>
          <input
            id="audit-company-id"
            type="text"
            value={companyId}
            onChange={(event) => setCompanyId(event.target.value)}
            placeholder="UUID da empresa"
            className={adminInputClasses}
            aria-invalid={companyIdInvalid || undefined}
            aria-describedby={companyIdInvalid ? "audit-company-id-error" : undefined}
          />
          {companyIdInvalid && (
            <p
              id="audit-company-id-error"
              role="alert"
              className="font-body text-body-sm text-rose-300"
            >
              Informe um UUID válido.
            </p>
          )}
        </div>
        <div className="flex min-w-[240px] flex-1 flex-col gap-1">
          <label
            htmlFor="audit-actor-id"
            className="font-label text-label-sm text-dark-on-surface-variant"
          >
            ID do ator
          </label>
          <input
            id="audit-actor-id"
            type="text"
            value={actorUserId}
            onChange={(event) => setActorUserId(event.target.value)}
            placeholder="UUID do usuário"
            className={adminInputClasses}
            aria-invalid={actorIdInvalid || undefined}
            aria-describedby={actorIdInvalid ? "audit-actor-id-error" : undefined}
          />
          {actorIdInvalid && (
            <p
              id="audit-actor-id-error"
              role="alert"
              className="font-body text-body-sm text-rose-300"
            >
              Informe um UUID válido.
            </p>
          )}
        </div>
      </FilterBar>

      {filtersInvalid ? (
        <EmptyState
          title="Filtro com identificador inválido"
          description="Os filtros de empresa e ator esperam UUIDs válidos. Corrija os valores ou limpe os filtros."
          action={
            <AdminButton variant="secondary" onClick={clearFilters}>
              Limpar filtros
            </AdminButton>
          }
        />
      ) : list.loading && !list.data ? (
        <TableSkeleton rows={8} cols={7} />
      ) : list.error && !list.data ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nenhum evento de auditoria encontrado"
          description={
            hasFilters
              ? "Ajuste os filtros ou limpe a busca para ver outros eventos."
              : "Ainda não há eventos registrados no log de auditoria."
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
              Não foi possível atualizar o log: {list.error}
            </InfoBanner>
          )}
          <div className={list.refreshing ? "opacity-60 transition-opacity" : undefined}>
            <TableWrap minWidth={1160} label="Log de auditoria">
              <thead>
                <tr>
                  <Th>Data / Hora</Th>
                  <Th>Ator</Th>
                  <Th>Ação</Th>
                  <Th>Entidade</Th>
                  <Th>Empresa</Th>
                  <Th>IP</Th>
                  <Th>Motivo</Th>
                  <Th className="w-12">
                    <span className="sr-only">Detalhes</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {items.map((log) => {
                  const expanded = expandedId === log.id;
                  return (
                    <React.Fragment key={log.id}>
                      <tr className="transition-colors hover:bg-dark-surface-container/40">
                        <Td className="whitespace-nowrap">{formatDateTime(log.createdAt)}</Td>
                        <Td>
                          <div className="flex flex-col gap-0.5">
                            <span className="font-label text-label-md text-dark-on-surface">
                              {log.actorUserId ? shortId(log.actorUserId) : "Sistema"}
                            </span>
                            <span className="font-body text-body-sm text-dark-on-surface-variant">
                              {log.actorRole || (log.actorUserId ? "—" : "automático")}
                            </span>
                          </div>
                        </Td>
                        <Td>
                          <span className="font-mono text-body-sm text-dark-on-surface">
                            {log.action || "—"}
                          </span>
                        </Td>
                        <Td>
                          <div className="flex flex-col gap-0.5">
                            <span className="font-label text-label-md text-dark-on-surface">
                              {log.entityType || "—"}
                            </span>
                            {log.entityId && (
                              <span className="font-mono text-body-sm text-dark-on-surface-variant">
                                {shortId(log.entityId)}
                              </span>
                            )}
                          </div>
                        </Td>
                        <Td>
                          {log.companyId ? (
                            <span className="font-mono text-body-sm" title={log.companyId}>
                              {shortId(log.companyId)}
                            </span>
                          ) : (
                            <span className="text-dark-on-surface-variant">—</span>
                          )}
                        </Td>
                        <Td className="whitespace-nowrap font-mono text-body-sm">
                          {log.ip || "—"}
                        </Td>
                        <Td>
                          <span className="block max-w-[220px] truncate" title={log.reason ?? undefined}>
                            {log.reason || "—"}
                          </span>
                        </Td>
                        <Td>
                          <button
                            type="button"
                            onClick={() => setExpandedId(expanded ? null : log.id)}
                            aria-expanded={expanded}
                            aria-label={
                              expanded
                                ? `Recolher detalhes do evento ${log.action}`
                                : `Expandir detalhes do evento ${log.action}`
                            }
                            className="rounded-md p-1.5 text-dark-on-surface-variant transition-colors hover:bg-dark-surface-container hover:text-dark-on-surface focus-visible:ring-2 focus-visible:ring-dark-primary/60"
                          >
                            {expanded ? (
                              <ChevronDown size={16} aria-hidden="true" />
                            ) : (
                              <ChevronRight size={16} aria-hidden="true" />
                            )}
                          </button>
                        </Td>
                      </tr>
                      {expanded && (
                        <tr className="bg-dark-surface-container/30">
                          <Td colSpan={8}>
                            <AuditDetail log={log} />
                          </Td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </TableWrap>
          </div>
          <Pagination
            page={list.data?.page ?? page}
            pageSize={list.data?.pageSize ?? PAGE_SIZE}
            total={list.data?.total ?? 0}
            onPageChange={(next) => {
              setExpandedId(null);
              setPage(next);
            }}
            loading={list.refreshing}
          />
        </>
      )}
    </div>
  );
}

function AuditDetail({ log }: { log: AdminAuditLog }) {
  const hasPayload = Boolean(log.beforeJson || log.afterJson);
  return (
    <div className="flex flex-col gap-4 py-1">
      <dl className="grid gap-3 font-body text-body-sm sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0">
          <dt className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
            ID do evento
          </dt>
          <dd className="break-all font-mono text-dark-on-surface">{log.id}</dd>
        </div>
        <div className="min-w-0">
          <dt className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
            Request ID
          </dt>
          <dd className="break-all font-mono text-dark-on-surface">{log.requestId || "—"}</dd>
        </div>
        <div className="min-w-0">
          <dt className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
            ID do ator
          </dt>
          <dd className="break-all font-mono text-dark-on-surface">{log.actorUserId || "—"}</dd>
        </div>
        <div className="min-w-0">
          <dt className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
            ID da entidade
          </dt>
          <dd className="break-all font-mono text-dark-on-surface">{log.entityId || "—"}</dd>
        </div>
      </dl>
      {hasPayload ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="min-w-0">
            <p className="mb-1.5 font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
              Antes (beforeJson)
            </p>
            <JsonBlock value={log.beforeJson} emptyLabel="Sem estado anterior registrado." />
          </div>
          <div className="min-w-0">
            <p className="mb-1.5 font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
              Depois (afterJson)
            </p>
            <JsonBlock value={log.afterJson} emptyLabel="Sem estado posterior registrado." />
          </div>
        </div>
      ) : (
        <p className="font-body text-body-sm text-dark-on-surface-variant">
          Este evento não possui payload before/after registrado.
        </p>
      )}
    </div>
  );
}
