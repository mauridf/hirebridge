"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AdminButton,
  AdminPageHeader,
  AdminTabs,
  Badge,
  EmptyState,
  ErrorState,
  Field,
  InfoBanner,
  KpiCard,
  Modal,
  PageSkeleton,
  StatusBadge,
  adminTextareaClasses,
  buttonClasses,
  type AdminTab,
} from "@/components/admin/admin-ui";
import { getErrorMessage, useAdminData } from "@/components/admin/hooks";
import {
  formatDateTime,
  formatNumber,
  formatRelative,
  getAdminOverview,
  listAdminModeration,
  moderationEntityLabel,
  moderationStatusMeta,
  resolveAdminModeration,
  shortId,
  type AdminModerationCase,
  type AdminOverview,
} from "@/lib/admin-api";

function normalizeStatus(status: string): string {
  return status.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

function isOpenStatus(status: string): boolean {
  const normalized = normalizeStatus(status);
  return normalized === "open" || normalized === "reviewing" || normalized === "inreview";
}

export default function AdminModeracaoPage() {
  const list = useAdminData(() => listAdminModeration(), []);
  const overview = useAdminData<AdminOverview | null>(
    () => getAdminOverview().catch(() => null),
    []
  );

  const [tab, setTab] = React.useState("all");
  const [selected, setSelected] = React.useState<AdminModerationCase | null>(null);
  const [resolution, setResolution] = React.useState("");
  const [dismiss, setDismiss] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const cases = React.useMemo(() => {
    const items = [...(list.data ?? [])];
    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return items;
  }, [list.data]);

  const counts = React.useMemo(() => {
    const result: Record<string, number> = {
      all: cases.length,
      open: 0,
      reviewing: 0,
      resolved: 0,
      dismissed: 0,
    };
    for (const item of cases) {
      const normalized = normalizeStatus(item.status);
      if (normalized in result) result[normalized] += 1;
      else result[normalized] = (result[normalized] ?? 0) + 1;
    }
    return result;
  }, [cases]);

  const filtered = React.useMemo(() => {
    if (tab === "all") return cases;
    return cases.filter((item) => normalizeStatus(item.status) === tab);
  }, [cases, tab]);

  const tabs: AdminTab[] = [
    { value: "all", label: "Todas", count: counts.all },
    { value: "open", label: "Abertas", count: counts.open ?? 0 },
    { value: "reviewing", label: "Em análise", count: counts.reviewing ?? 0 },
    { value: "resolved", label: "Resolvidas", count: counts.resolved ?? 0 },
    { value: "dismissed", label: "Dispensadas", count: counts.dismissed ?? 0 },
  ];

  const openModal = (item: AdminModerationCase) => {
    setSelected(item);
    setResolution("");
    setDismiss(false);
    setFormError(null);
  };

  const closeModal = () => {
    if (saving) return;
    setSelected(null);
  };

  const handleResolve = async () => {
    if (!selected) return;
    if (!resolution.trim()) {
      setFormError("Informe a resolução antes de confirmar.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await resolveAdminModeration(selected.id, {
        resolution: resolution.trim(),
        dismiss,
      });
      toast.success(dismiss ? "Denúncia dispensada e registrada na auditoria." : "Denúncia resolvida com sucesso.");
      setSelected(null);
      list.reload();
      overview.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (list.loading && !list.data) {
    return <PageSkeleton cards={3} />;
  }

  const overviewData = overview.data;
  const inReviewCount = counts.reviewing ?? 0;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Moderação de vagas"
        subtitle="Fila de denúncias e casos de moderação de vagas, empresas e perfis."
        actions={
          <AdminButton variant="ghost" onClick={list.reload} loading={list.refreshing}>
            Atualizar
          </AdminButton>
        }
      />

      <section
        aria-label="Indicadores de moderação"
        className="grid gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Fila aberta"
          value={overviewData ? formatNumber(overviewData.moderation.open) : "—"}
          hint="denúncias aguardando tratamento"
          tone={overviewData && overviewData.moderation.open > 0 ? "warning" : "default"}
          loading={overview.loading && !overviewData}
        />
        <KpiCard
          label="Em análise"
          value={formatNumber(inReviewCount)}
          hint="casos em revisão nesta lista"
        />
        <KpiCard
          label="Resolvidas (30 dias)"
          value={overviewData ? formatNumber(overviewData.moderation.resolved30d) : "—"}
          hint="casos encerrados no período"
          loading={overview.loading && !overviewData}
        />
        <KpiCard
          label="Total de casos"
          value={formatNumber(cases.length)}
          hint="histórico carregado"
        />
      </section>

      <AdminTabs tabs={tabs} value={tab} onChange={setTab} label="Filtrar casos de moderação por status" />

      {list.error && !list.data ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : list.error && list.data ? (
        <InfoBanner tone="warning">
          Não foi possível atualizar a fila de moderação: {list.error}
        </InfoBanner>
      ) : null}

      {list.data && filtered.length === 0 ? (
        <EmptyState
          title={tab === "all" ? "Nenhuma denúncia registrada" : "Nenhum caso nesta fila"}
          description={
            tab === "all"
              ? "Ainda não há casos de moderação na plataforma."
              : "Não há casos com o status selecionado. Escolha outra aba para ver a fila."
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
        <ul
          className={
            list.refreshing
              ? "flex flex-col gap-gutter-md opacity-60 transition-opacity"
              : "flex flex-col gap-gutter-md"
          }
        >
          {filtered.map((item) => {
            const open = isOpenStatus(item.status);
            const statusMeta = moderationStatusMeta(item.status);
            const isJob = normalizeStatus(item.entityType) === "job";
            return (
              <li
                key={item.id}
                className="rounded-xl border border-dark-outline-variant bg-dark-surface-container-low p-gutter-lg"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="teal">
                        {moderationEntityLabel(item.entityType)} · {shortId(item.entityId)}
                      </Badge>
                      <StatusBadge meta={statusMeta} />
                      <span className="font-body text-body-sm text-dark-on-surface-variant">
                        {formatDateTime(item.createdAt)} · {formatRelative(item.createdAt)}
                      </span>
                    </div>
                    <h2 className="mt-2.5 font-title text-title-md text-dark-on-surface">
                      {item.reason || "Denúncia sem motivo informado"}
                    </h2>
                    {item.details ? (
                      <blockquote className="mt-2 rounded-lg border-l-2 border-dark-outline bg-dark-surface-container px-3.5 py-2.5 font-body text-body-md text-dark-on-surface-variant">
                        {item.details}
                      </blockquote>
                    ) : (
                      <p className="mt-2 font-body text-body-sm text-dark-on-surface-variant">
                        Nenhum detalhe adicional informado pelo denunciante.
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-body-sm text-dark-on-surface-variant">
                      <span className="font-mono">Caso {shortId(item.id, 12)}</span>
                      {item.companyId && (
                        <Link
                          href={`/admin/empresas/${item.companyId}`}
                          className="text-dark-primary hover:underline"
                        >
                          Empresa {shortId(item.companyId)}
                        </Link>
                      )}
                      {isJob && (
                        <Link
                          href={`/admin/vagas/${item.entityId}`}
                          className="text-dark-primary hover:underline"
                        >
                          Abrir vaga
                        </Link>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-stretch">
                    {open ? (
                      <AdminButton variant="primary" onClick={() => openModal(item)}>
                        Resolver
                      </AdminButton>
                    ) : (
                      <span className="inline-flex items-center justify-center rounded-lg border border-dark-outline-variant px-3 py-1.5 font-label text-label-md text-dark-on-surface-variant">
                        Caso encerrado
                      </span>
                    )}
                    {item.companyId && (
                      <Link
                        href={`/admin/empresas/${item.companyId}`}
                        className={buttonClasses("secondary")}
                      >
                        Ver empresa
                      </Link>
                    )}
                    {isJob && (
                      <Link
                        href={`/admin/vagas/${item.entityId}`}
                        className={buttonClasses("secondary")}
                      >
                        Moderar vaga
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={selected !== null}
        onClose={closeModal}
        title="Resolver denúncia"
        description={
          selected
            ? `${moderationEntityLabel(selected.entityType)} ${shortId(selected.entityId)} · ${selected.reason || "sem motivo informado"}`
            : undefined
        }
        size="md"
        footer={
          <>
            <AdminButton variant="ghost" onClick={closeModal} disabled={saving}>
              Cancelar
            </AdminButton>
            <AdminButton
              variant={dismiss ? "secondary" : "primary"}
              onClick={() => void handleResolve()}
              loading={saving}
            >
              {dismiss ? "Dispensar denúncia" : "Resolver denúncia"}
            </AdminButton>
          </>
        }
      >
        {selected && (
          <div className="flex flex-col gap-4">
            {selected.details && (
              <div className="rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3">
                <p className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
                  Detalhes da denúncia
                </p>
                <p className="mt-1 font-body text-body-md text-dark-on-surface">
                  {selected.details}
                </p>
              </div>
            )}
            <Field
              label="Resolução (registrada na auditoria)"
              htmlFor="moderation-resolution"
              error={formError}
              hint="Descreva a decisão tomada e as ações aplicadas à empresa ou vaga."
            >
              <textarea
                id="moderation-resolution"
                rows={4}
                value={resolution}
                onChange={(event) => setResolution(event.target.value)}
                className={adminTextareaClasses}
                placeholder="Ex.: Conteúdo ajustado pela empresa; denúncia procedente e vaga pausada."
                aria-invalid={Boolean(formError) || undefined}
              />
            </Field>
            <div className="flex items-start gap-2.5 rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3">
              <input
                id="moderation-dismiss"
                type="checkbox"
                checked={dismiss}
                onChange={(event) => setDismiss(event.target.checked)}
                className="mt-0.5 size-4 accent-[#37BDBD]"
              />
              <label htmlFor="moderation-dismiss" className="font-body text-body-md text-dark-on-surface">
                Dispensar denúncia (falso positivo)
                <span className="mt-0.5 block font-body text-body-sm text-dark-on-surface-variant">
                  Marca o caso como dispensado em vez de resolvido. Use quando não houver violação.
                </span>
              </label>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
