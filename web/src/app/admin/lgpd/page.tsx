"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AdminButton,
  AdminPageHeader,
  AdminTabs,
  Badge,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  InfoBanner,
  KpiCard,
  Modal,
  PageSkeleton,
  StatusBadge,
  TableWrap,
  Td,
  Th,
  adminTextareaClasses,
  type AdminTab,
} from "@/components/admin/admin-ui";
import { getErrorMessage, useAdminData } from "@/components/admin/hooks";
import {
  formatDate,
  formatDateTime,
  formatNumber,
  isLgpdOverdue,
  lgpdProtocol,
  lgpdStatusMeta,
  lgpdTypeLabel,
  listAdminLgpdRequests,
  processAdminLgpdRequest,
  shortId,
  type AdminLgpdAction,
  type AdminLgpdRequest,
} from "@/lib/admin-api";

function normalizeStatus(status: string): string {
  return status.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

function dueInfo(request: AdminLgpdRequest): { text: string; overdue: boolean } {
  const normalized = normalizeStatus(request.status);
  if (normalized === "completed" || normalized === "rejected") {
    return {
      text: request.completedAt ? `Concluída em ${formatDate(request.completedAt)}` : "—",
      overdue: false,
    };
  }
  if (!request.dueAt) return { text: "—", overdue: false };
  const due = new Date(request.dueAt).getTime();
  if (!Number.isFinite(due)) return { text: "—", overdue: false };
  const diffDays = Math.ceil((due - Date.now()) / 86_400_000);
  if (diffDays < 0) {
    const late = Math.abs(diffDays);
    return {
      text: `Vencida há ${late} ${late === 1 ? "dia" : "dias"} (venceu ${formatDate(request.dueAt)})`,
      overdue: true,
    };
  }
  if (diffDays === 0) {
    return { text: `Vence hoje (${formatDate(request.dueAt)})`, overdue: false };
  }
  return {
    text: `${diffDays} ${diffDays === 1 ? "dia" : "dias"} (vence ${formatDate(request.dueAt)})`,
    overdue: false,
  };
}

export default function AdminLgpdPage() {
  const list = useAdminData(() => listAdminLgpdRequests(), []);

  const [tab, setTab] = React.useState("all");
  const [acting, setActing] = React.useState<{ id: string; action: AdminLgpdAction } | null>(
    null
  );
  const [completeTarget, setCompleteTarget] = React.useState<AdminLgpdRequest | null>(null);
  const [rejectTarget, setRejectTarget] = React.useState<AdminLgpdRequest | null>(null);
  const [notes, setNotes] = React.useState("");
  const [notesError, setNotesError] = React.useState<string | null>(null);

  const requests = React.useMemo(() => {
    const items = [...(list.data ?? [])];
    items.sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());
    return items;
  }, [list.data]);

  const counts = React.useMemo(() => {
    const result: Record<string, number> = {
      all: requests.length,
      pending: 0,
      processing: 0,
      completed: 0,
      rejected: 0,
    };
    for (const item of requests) {
      const normalized = normalizeStatus(item.status);
      if (normalized in result) result[normalized] += 1;
      else result[normalized] = (result[normalized] ?? 0) + 1;
    }
    return result;
  }, [requests]);

  const overdueCount = React.useMemo(
    () => requests.filter((item) => isLgpdOverdue(item)).length,
    [requests]
  );
  const openCount = (counts.pending ?? 0) + (counts.processing ?? 0);

  const filtered = React.useMemo(() => {
    if (tab === "all") return requests;
    return requests.filter((item) => normalizeStatus(item.status) === tab);
  }, [requests, tab]);

  const tabs: AdminTab[] = [
    { value: "all", label: "Todas", count: counts.all },
    { value: "pending", label: "Pendentes", count: counts.pending ?? 0 },
    { value: "processing", label: "Em processamento", count: counts.processing ?? 0 },
    { value: "completed", label: "Concluídas", count: counts.completed ?? 0 },
    { value: "rejected", label: "Rejeitadas", count: counts.rejected ?? 0 },
  ];

  const runAction = async (
    request: AdminLgpdRequest,
    action: AdminLgpdAction,
    actionNotes?: string
  ): Promise<boolean> => {
    setActing({ id: request.id, action });
    try {
      await processAdminLgpdRequest(request.id, {
        action,
        notes: actionNotes?.trim() ? actionNotes.trim() : undefined,
      });
      const message =
        action === "start"
          ? "Solicitação iniciada."
          : action === "complete"
            ? "Solicitação concluída."
            : "Solicitação rejeitada.";
      toast.success(message);
      list.reload();
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    } finally {
      setActing(null);
    }
  };

  const openReject = (request: AdminLgpdRequest) => {
    setRejectTarget(request);
    setNotes("");
    setNotesError(null);
  };

  const closeReject = () => {
    if (acting) return;
    setRejectTarget(null);
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    if (!notes.trim()) {
      setNotesError("Informe o motivo da rejeição.");
      return;
    }
    const ok = await runAction(rejectTarget, "reject", notes);
    if (ok) setRejectTarget(null);
  };

  const confirmComplete = async () => {
    if (!completeTarget) return;
    const ok = await runAction(completeTarget, "complete");
    if (ok) setCompleteTarget(null);
  };

  if (list.loading && !list.data) {
    return <PageSkeleton cards={4} />;
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Solicitações LGPD"
        subtitle="Pedidos de titulares para acesso, portabilidade, correção e exclusão de dados · prazo legal de 15 dias."
        actions={
          <AdminButton variant="ghost" onClick={list.reload} loading={list.refreshing}>
            Atualizar
          </AdminButton>
        }
      />

      <section
        aria-label="Indicadores LGPD"
        className="grid gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Em aberto"
          value={formatNumber(openCount)}
          hint={`${formatNumber(counts.pending ?? 0)} pendentes · ${formatNumber(counts.processing ?? 0)} em processamento`}
          tone={openCount > 0 ? "warning" : "default"}
        />
        <KpiCard
          label="Atrasadas"
          value={formatNumber(overdueCount)}
          hint="fora do prazo legal de 15 dias"
          tone={overdueCount > 0 ? "danger" : "success"}
        />
        <KpiCard
          label="Concluídas"
          value={formatNumber(counts.completed ?? 0)}
          hint="solicitações atendidas"
          tone="success"
        />
        <KpiCard
          label="Rejeitadas"
          value={formatNumber(counts.rejected ?? 0)}
          hint="solicitações recusadas com justificativa"
        />
      </section>

      <AdminTabs tabs={tabs} value={tab} onChange={setTab} label="Filtrar solicitações LGPD por status" />

      {list.error && !list.data ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : list.error && list.data ? (
        <InfoBanner tone="warning">
          Não foi possível atualizar a fila LGPD: {list.error}
        </InfoBanner>
      ) : null}

      {list.data && filtered.length === 0 ? (
        <EmptyState
          title={tab === "all" ? "Nenhuma solicitação LGPD" : "Nenhuma solicitação nesta fila"}
          description={
            tab === "all"
              ? "Ainda não há solicitações de titulares registradas na plataforma."
              : "Não há solicitações com o status selecionado."
          }
          action={
            tab !== "all" ? (
              <AdminButton variant="secondary" onClick={() => setTab("all")}>
                Ver todas
              </AdminButton>
            ) : undefined
          }
        />
      ) : (
        list.data && (
          <div className={list.refreshing ? "opacity-60 transition-opacity" : undefined}>
            <TableWrap minWidth={1120} label="Lista de solicitações LGPD">
              <thead>
                <tr>
                  <Th>Protocolo</Th>
                  <Th>Titular</Th>
                  <Th>Tipo</Th>
                  <Th>Solicitada em</Th>
                  <Th>Prazo</Th>
                  <Th>Status</Th>
                  <Th>Ações</Th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((request) => {
                  const status = normalizeStatus(request.status);
                  const due = dueInfo(request);
                  const isActing = acting?.id === request.id;
                  return (
                    <tr
                      key={request.id}
                      className="transition-colors hover:bg-dark-surface-container/40"
                    >
                      <Td className="whitespace-nowrap">
                        <span className="font-mono text-body-sm text-dark-on-surface">
                          {lgpdProtocol(request)}
                        </span>
                      </Td>
                      <Td>
                        {request.userId ? (
                          <Link
                            href={`/admin/usuarios/${request.userId}`}
                            className="font-label text-label-md text-dark-on-surface hover:text-dark-primary hover:underline"
                            title={request.userId}
                          >
                            Usuário {shortId(request.userId)}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </Td>
                      <Td>{lgpdTypeLabel(request.type)}</Td>
                      <Td className="whitespace-nowrap">
                        <span className="block">{formatDate(request.requestedAt)}</span>
                        <span className="block font-body text-body-sm text-dark-on-surface-variant">
                          {formatDateTime(request.requestedAt)}
                        </span>
                      </Td>
                      <Td>
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={
                              due.overdue
                                ? "font-body text-body-md text-rose-300"
                                : "font-body text-body-md text-dark-on-surface"
                            }
                          >
                            {due.text}
                          </span>
                          {due.overdue && <Badge tone="danger">Atrasada</Badge>}
                        </div>
                      </Td>
                      <Td>
                        <StatusBadge meta={lgpdStatusMeta(request.status)} />
                      </Td>
                      <Td>
                        {status === "pending" && (
                          <div className="flex flex-wrap items-center gap-2">
                            <AdminButton
                              variant="primary"
                              loading={isActing && acting?.action === "start"}
                              disabled={acting !== null && !(isActing && acting.action === "start")}
                              onClick={() => void runAction(request, "start")}
                            >
                              Iniciar
                            </AdminButton>
                            <AdminButton
                              variant="danger"
                              disabled={acting !== null}
                              onClick={() => openReject(request)}
                            >
                              Rejeitar
                            </AdminButton>
                          </div>
                        )}
                        {status === "processing" && (
                          <div className="flex flex-wrap items-center gap-2">
                            <AdminButton
                              variant="primary"
                              loading={isActing && acting?.action === "complete"}
                              disabled={acting !== null && !(isActing && acting.action === "complete")}
                              onClick={() => setCompleteTarget(request)}
                            >
                              Concluir
                            </AdminButton>
                            <AdminButton
                              variant="danger"
                              disabled={acting !== null}
                              onClick={() => openReject(request)}
                            >
                              Rejeitar
                            </AdminButton>
                          </div>
                        )}
                        {(status === "completed" || status === "rejected") && (
                          <span className="font-body text-body-sm text-dark-on-surface-variant">
                            {request.completedAt
                              ? `Finalizada em ${formatDate(request.completedAt)}`
                              : "Finalizada"}
                          </span>
                        )}
                        {status !== "pending" &&
                          status !== "processing" &&
                          status !== "completed" &&
                          status !== "rejected" && (
                            <span className="font-body text-body-sm text-dark-on-surface-variant">
                              Sem ações disponíveis
                            </span>
                          )}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
          </div>
        )
      )}

      <ConfirmDialog
        open={completeTarget !== null}
        onClose={() => {
          if (!acting) setCompleteTarget(null);
        }}
        onConfirm={() => void confirmComplete()}
        title="Concluir solicitação LGPD"
        description={
          completeTarget
            ? `Concluir a solicitação ${lgpdProtocol(completeTarget)} (${lgpdTypeLabel(completeTarget.type)})? Confirme que o titular já foi atendido antes de finalizar.`
            : undefined
        }
        confirmLabel="Concluir solicitação"
        loading={acting?.action === "complete"}
      />

      <Modal
        open={rejectTarget !== null}
        onClose={closeReject}
        title="Rejeitar solicitação LGPD"
        description={
          rejectTarget
            ? `${lgpdProtocol(rejectTarget)} · ${lgpdTypeLabel(rejectTarget.type)}`
            : undefined
        }
        size="md"
        footer={
          <>
            <AdminButton variant="ghost" onClick={closeReject} disabled={acting !== null}>
              Cancelar
            </AdminButton>
            <AdminButton
              variant="danger"
              onClick={() => void confirmReject()}
              loading={acting?.action === "reject"}
            >
              Rejeitar solicitação
            </AdminButton>
          </>
        }
      >
        <Field
          label="Motivo da rejeição"
          htmlFor="lgpd-reject-notes"
          error={notesError}
          hint="O motivo é registrado na auditoria e fica vinculado à solicitação."
        >
          <textarea
            id="lgpd-reject-notes"
            rows={4}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className={adminTextareaClasses}
            placeholder="Ex.: solicitação duplicada ou titular não comprovou identidade."
            aria-invalid={Boolean(notesError) || undefined}
          />
        </Field>
      </Modal>
    </div>
  );
}
