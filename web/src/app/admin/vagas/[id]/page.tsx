"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  AdminButton,
  AdminPageHeader,
  ConfirmDialog,
  DetailItem,
  ErrorState,
  Field,
  InfoBanner,
  PageSkeleton,
  Panel,
  SelectField,
  StatusBadge,
  adminTextareaClasses,
  buttonClasses,
  type AdminButtonVariant,
} from "@/components/admin/admin-ui";
import { getErrorMessage, useAdminData } from "@/components/admin/hooks";
import {
  companyStatusMeta,
  contractTypeLabel,
  findAdminJobById,
  formatDate,
  formatDateTime,
  formatNumber,
  formatRelative,
  getAdminCompany,
  jobStatusMeta,
  listAdminModeration,
  moderationStatusMeta,
  moderateAdminJob,
  seniorityLabel,
  shortId,
  workModelLabel,
  type AdminCompanyDetail,
  type AdminJobListItem,
  type AdminJobModerationAction,
  type AdminModerationCase,
} from "@/lib/admin-api";

const REASON_PRESETS = [
  "Conteúdo discriminatório",
  "Cobrança de taxa ao candidato",
  "Suspeita de fraude / phishing",
  "Vaga fantasma / sem retorno",
  "Falso positivo — manter publicada",
];

interface ModerationActionConfig {
  action: AdminJobModerationAction;
  label: string;
  variant: AdminButtonVariant;
  requiresReason?: boolean;
  helper: string;
}

const MODERATION_ACTIONS: ModerationActionConfig[] = [
  {
    action: "approve",
    label: "Aprovar vaga",
    variant: "primary",
    helper: "Aprova a vaga e mantém a publicação ativa.",
  },
  {
    action: "republish",
    label: "Republicar vaga",
    variant: "primary",
    helper: "Volta a publicar uma vaga pausada ou encerrada.",
  },
  {
    action: "pause",
    label: "Pausar para ajuste",
    variant: "secondary",
    helper: "Pausa a vaga e solicita ajustes à empresa.",
  },
  {
    action: "close",
    label: "Encerrar vaga",
    variant: "secondary",
    helper: "Encerra a vaga e interrompe novas candidaturas.",
  },
  {
    action: "remove",
    label: "Remover vaga",
    variant: "danger",
    requiresReason: true,
    helper: "Remove a vaga da plataforma. Exige justificativa.",
  },
];

interface JobModerationData {
  job: AdminJobListItem;
  company: AdminCompanyDetail | null;
  cases: AdminModerationCase[];
}

export default function AdminVagaModerationPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const { data, loading, refreshing, error, reload } = useAdminData<JobModerationData>(
    async () => {
      const job = await findAdminJobById(id);
      const [company, moderation] = await Promise.all([
        job.companyId ? getAdminCompany(job.companyId).catch(() => null) : Promise.resolve(null),
        listAdminModeration().catch(() => [] as AdminModerationCase[]),
      ]);
      const cases = moderation.filter(
        (item) => item.entityId.toLowerCase() === job.id.toLowerCase()
      );
      return { job, company, cases };
    },
    [id]
  );

  const [preset, setPreset] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [acting, setActing] = React.useState<AdminJobModerationAction | null>(null);
  const [confirmRemove, setConfirmRemove] = React.useState(false);

  const runModeration = async (action: AdminJobModerationAction, label: string) => {
    setActing(action);
    try {
      await moderateAdminJob(id, {
        action,
        reason: reason.trim() ? reason.trim() : undefined,
      });
      toast.success(`${label}: ação registrada com sucesso.`);
      setConfirmRemove(false);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setActing(null);
    }
  };

  const requestAction = (config: ModerationActionConfig) => {
    if (config.requiresReason && !reason.trim()) {
      toast.error("Informe a justificativa antes de remover a vaga.");
      return;
    }
    if (config.action === "remove") {
      setConfirmRemove(true);
      return;
    }
    void runModeration(config.action, config.label);
  };

  if (loading && !data) {
    return <PageSkeleton cards={0} />;
  }

  if (error && !data) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <AdminPageHeader
          title="Moderação de vaga"
          breadcrumb={{ href: "/admin/vagas", label: "Vagas" }}
        />
        <ErrorState
          title="Não foi possível carregar a vaga"
          message={error}
          onRetry={reload}
        />
        <Link href="/admin/vagas" className={buttonClasses("secondary", "sm", "w-fit")}>
          Voltar para vagas
        </Link>
      </div>
    );
  }

  if (!data) return null;

  const { job, company, cases } = data;
  const openCases = cases.filter((item) => {
    const status = item.status.trim().toLowerCase();
    return status === "open" || status === "reviewing";
  }).length;
  const isActing = acting !== null;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        breadcrumb={{ href: "/admin/vagas", label: "Moderação / Vagas" }}
        title={job.title || "Vaga sem título"}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link
              href={`/admin/empresas/${job.companyId}`}
              className="text-dark-primary hover:underline"
            >
              {job.companyName || shortId(job.companyId)}
            </Link>
            <span aria-hidden="true">·</span>
            <span>{workModelLabel(job.workModel)}</span>
            <span aria-hidden="true">·</span>
            <span>{contractTypeLabel(job.contractType)}</span>
            <span aria-hidden="true">·</span>
            <span>{seniorityLabel(job.seniority)}</span>
          </span>
        }
        meta={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge meta={jobStatusMeta(job.status)} />
            <span className="font-mono text-body-sm text-dark-on-surface-variant">
              {job.id}
            </span>
          </span>
        }
        actions={
          <>
            <AdminButton variant="ghost" onClick={reload} loading={refreshing}>
              Atualizar
            </AdminButton>
            <Link
              href={`/admin/empresas/${job.companyId}`}
              className={buttonClasses("secondary")}
            >
              Ver empresa
            </Link>
          </>
        }
      />

      {refreshing && (
        <InfoBanner tone="info">Atualizando dados da vaga...</InfoBanner>
      )}

      <div className="grid gap-gutter-lg xl:grid-cols-12">
        <div className="flex flex-col gap-gutter-lg xl:col-span-8">
          <Panel title="Dados da vaga">
            <dl className="grid gap-4 sm:grid-cols-2">
              <DetailItem label="Título">{job.title || "—"}</DetailItem>
              <DetailItem label="Empresa">
                <Link
                  href={`/admin/empresas/${job.companyId}`}
                  className="text-dark-primary hover:underline"
                >
                  {job.companyName || shortId(job.companyId)}
                </Link>
              </DetailItem>
              <DetailItem label="Status">
                <StatusBadge meta={jobStatusMeta(job.status)} />
              </DetailItem>
              <DetailItem label="ID da vaga">
                <span className="font-mono text-body-sm">{job.id}</span>
              </DetailItem>
              <DetailItem label="Slug">
                <span className="font-mono text-body-sm">{job.slug || "—"}</span>
              </DetailItem>
              <DetailItem label="Modalidade">{workModelLabel(job.workModel)}</DetailItem>
              <DetailItem label="Contrato">{contractTypeLabel(job.contractType)}</DetailItem>
              <DetailItem label="Senioridade">{seniorityLabel(job.seniority)}</DetailItem>
              <DetailItem label="Candidaturas">
                {formatNumber(job.applicationsCount)}
              </DetailItem>
              <DetailItem label="Publicada em">
                {job.publishedAt ? formatDateTime(job.publishedAt) : "Não publicada"}
              </DetailItem>
              <DetailItem label="Criada em">{formatDateTime(job.createdAt)}</DetailItem>
              <DetailItem label="ID da empresa">
                <span className="font-mono text-body-sm">{job.companyId || "—"}</span>
              </DetailItem>
            </dl>
          </Panel>

          <Panel
            title="Denúncias e sinais"
            description={
              cases.length === 0
                ? "Nenhum caso de moderação vinculado a esta vaga"
                : `${cases.length} caso(s) vinculado(s) · ${openCases} em aberto`
            }
            actions={
              <Link href="/admin/moderacao" className={buttonClasses("subtle")}>
                Abrir fila de moderação
              </Link>
            }
          >
            {cases.length === 0 ? (
              <p className="font-body text-body-sm text-dark-on-surface-variant">
                Nenhuma denúncia registrada para esta vaga até o momento.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {cases.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-label text-label-md text-dark-on-surface">
                          <span className="font-mono text-dark-on-surface-variant">
                            #{shortId(item.id, 6).toUpperCase()}
                          </span>{" "}
                          · {item.reason || "Sem motivo informado"}
                        </p>
                        <p className="mt-0.5 font-body text-body-sm text-dark-on-surface-variant">
                          {formatDateTime(item.createdAt)} ({formatRelative(item.createdAt)})
                        </p>
                      </div>
                      <StatusBadge meta={moderationStatusMeta(item.status)} />
                    </div>
                    {item.details && (
                      <blockquote className="mt-2.5 border-l-2 border-dark-outline pl-3 font-body text-body-sm text-dark-on-surface-variant">
                        {item.details}
                      </blockquote>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Histórico da empresa" description="Contexto do tenant responsável pela vaga">
            {!company ? (
              <p className="font-body text-body-sm text-dark-on-surface-variant">
                Não foi possível carregar os dados da empresa.{" "}
                <Link
                  href={`/admin/empresas/${job.companyId}`}
                  className="text-dark-primary hover:underline"
                >
                  Abrir perfil da empresa
                </Link>
              </p>
            ) : (
              <>
                <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <DetailItem label="Razão social">{company.legalName || "—"}</DetailItem>
                  <DetailItem label="CNPJ">
                    <span className="font-mono text-body-sm">{company.cnpj || "—"}</span>
                  </DetailItem>
                  <DetailItem label="Plano atual">
                    {company.plan ? `${company.plan.name || company.plan.code}` : "Sem plano"}
                  </DetailItem>
                  <DetailItem label="Status da empresa">
                    <StatusBadge meta={companyStatusMeta(company.status)} />
                  </DetailItem>
                  <DetailItem label="Conta criada em">{formatDate(company.createdAt)}</DetailItem>
                  <DetailItem label="Vagas ativas">
                    {formatNumber(company.stats.activeJobs)} de {formatNumber(company.stats.totalJobs)}
                  </DetailItem>
                  <DetailItem label="Candidaturas">
                    {formatNumber(company.stats.applications)}
                  </DetailItem>
                  <DetailItem label="Contratações">
                    {formatNumber(company.stats.hires)}
                  </DetailItem>
                  <DetailItem label="Execuções de IA (30d)">
                    {formatNumber(company.stats.aiRuns30d)}
                  </DetailItem>
                </dl>
                <div className="mt-4">
                  <Link
                    href={`/admin/empresas/${company.id}`}
                    className={buttonClasses("secondary")}
                  >
                    Ver perfil da empresa
                  </Link>
                </div>
              </>
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-gutter-lg xl:col-span-4">
          <Panel
            title="Decisão de moderação"
            description="A decisão é registrada na auditoria com o motivo informado."
          >
            <div className="flex flex-col gap-4">
              <SelectField
                label="Motivo principal"
                value={preset}
                onChange={(value) => {
                  setPreset(value);
                  if (value) setReason(value);
                }}
                options={[
                  { value: "", label: "Selecione um motivo..." },
                  ...REASON_PRESETS.map((item) => ({ value: item, label: item })),
                ]}
              />
              <Field
                label="Justificativa (registrada na auditoria)"
                htmlFor="moderation-reason"
                hint="Opcional para aprovar, pausar ou republicar. Obrigatória para remover."
              >
                <textarea
                  id="moderation-reason"
                  className={adminTextareaClasses}
                  rows={4}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Descreva o motivo da decisão e as orientações para a empresa..."
                />
              </Field>

              <div className="flex flex-col gap-2">
                {MODERATION_ACTIONS.map((config) => (
                  <div key={config.action} className="flex flex-col gap-1">
                    <AdminButton
                      variant={config.variant}
                      size="md"
                      className="w-full"
                      loading={acting === config.action}
                      disabled={isActing && acting !== config.action}
                      onClick={() => requestAction(config)}
                    >
                      {config.label}
                    </AdminButton>
                    <span className="font-body text-body-sm text-dark-on-surface-variant">
                      {config.helper}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          <Panel title="Resumo">
            <dl className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <dt className="font-body text-body-sm text-dark-on-surface-variant">Status atual</dt>
                <dd>
                  <StatusBadge meta={jobStatusMeta(job.status)} />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-body text-body-sm text-dark-on-surface-variant">
                  Denúncias em aberto
                </dt>
                <dd className="font-label text-label-md tabular-nums text-dark-on-surface">
                  {formatNumber(openCases)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-body text-body-sm text-dark-on-surface-variant">
                  Total de denúncias
                </dt>
                <dd className="font-label text-label-md tabular-nums text-dark-on-surface">
                  {formatNumber(cases.length)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-body text-body-sm text-dark-on-surface-variant">
                  Candidaturas
                </dt>
                <dd className="font-label text-label-md tabular-nums text-dark-on-surface">
                  {formatNumber(job.applicationsCount)}
                </dd>
              </div>
            </dl>
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        open={confirmRemove}
        onClose={() => {
          if (!acting) setConfirmRemove(false);
        }}
        onConfirm={() => void runModeration("remove", "Remover vaga")}
        title="Remover vaga"
        description={`Remover "${job.title}" da plataforma? Esta ação fica registrada na auditoria e não pode ser desfeita por aqui.`}
        confirmLabel="Remover vaga"
        tone="danger"
        loading={acting === "remove"}
      >
        <div className="rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3">
          <p className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
            Justificativa
          </p>
          <p className="mt-1 font-body text-body-md text-dark-on-surface">{reason.trim()}</p>
        </div>
      </ConfirmDialog>
    </div>
  );
}
