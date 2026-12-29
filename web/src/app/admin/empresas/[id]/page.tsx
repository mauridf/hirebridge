"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  AdminButton,
  AdminPageHeader,
  Badge,
  ConfirmDialog,
  DetailItem,
  EmptyState,
  ErrorState,
  InfoBanner,
  KpiCard,
  PageSkeleton,
  Panel,
  StatusBadge,
  TableWrap,
  Td,
  Th,
  buttonClasses,
} from "@/components/admin/admin-ui";
import { getErrorMessage, useAdminData } from "@/components/admin/hooks";
import {
  billingCycleLabel,
  companyStatusMeta,
  formatBRL,
  formatDate,
  formatNumber,
  getAdminCompany,
  roleLabel,
  setAdminCompanyStatus,
  shortId,
  subscriptionStatusMeta,
  type AdminCompanyStatusAction,
} from "@/lib/admin-api";

export default function AdminEmpresaDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const { data: company, loading, refreshing, error, reload } = useAdminData(
    () => getAdminCompany(id),
    [id]
  );

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [acting, setActing] = React.useState(false);

  const isSuspended = (company?.status ?? "").trim().toLowerCase() === "suspended";
  const nextStatus: AdminCompanyStatusAction = isSuspended ? "active" : "suspended";

  const handleToggleStatus = async () => {
    setActing(true);
    try {
      await setAdminCompanyStatus(id, nextStatus);
      toast.success(
        nextStatus === "suspended"
          ? "Empresa suspensa com sucesso."
          : "Empresa reativada com sucesso."
      );
      setConfirmOpen(false);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setActing(false);
    }
  };

  if (loading && !company) {
    return <PageSkeleton cards={4} />;
  }

  if (error && !company) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <AdminPageHeader
          title="Detalhe da empresa"
          breadcrumb={{ href: "/admin/empresas", label: "Empresas" }}
        />
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  if (!company) return null;

  const statusMeta = companyStatusMeta(company.status);
  const plan = company.plan;
  const subscriptionMeta = plan ? subscriptionStatusMeta(plan.status) : null;
  const displayName = company.tradeName || company.legalName || shortId(company.id);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        breadcrumb={{ href: "/admin/empresas", label: "Empresas" }}
        title={displayName}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{company.legalName || "—"}</span>
            <span aria-hidden="true">·</span>
            <span>CNPJ {company.cnpj || "—"}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-body-sm">ID {company.id}</span>
          </span>
        }
        meta={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge meta={statusMeta} />
            {plan && (
              <Badge tone="teal">
                Plano {plan.name || plan.code}
              </Badge>
            )}
            {company.slug && (
              <span className="font-mono text-body-sm text-dark-on-surface-variant">
                /{company.slug}
              </span>
            )}
          </span>
        }
        actions={
          <>
            <AdminButton variant="ghost" onClick={reload} loading={refreshing}>
              Atualizar
            </AdminButton>
            <Link
              href={`/admin/vagas?companyId=${encodeURIComponent(company.id)}`}
              className={buttonClasses("secondary")}
            >
              Ver vagas da empresa
            </Link>
            <AdminButton
              variant={isSuspended ? "primary" : "danger"}
              onClick={() => setConfirmOpen(true)}
            >
              {isSuspended ? "Reativar empresa" : "Suspender empresa"}
            </AdminButton>
          </>
        }
      />

      {error && (
        <InfoBanner tone="warning">
          Não foi possível atualizar os dados da empresa: {error}
        </InfoBanner>
      )}

      <section
        aria-label="Resumo da empresa"
        className="grid gap-gutter-md sm:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          label="Plano atual"
          value={plan ? plan.name || plan.code : "Sem plano"}
          hint={plan ? `${plan.code} · ${billingCycleLabel(plan.billingCycle)}` : "Nenhuma assinatura vinculada"}
        />
        <KpiCard
          label="Vagas ativas"
          value={formatNumber(company.stats.activeJobs)}
          hint={`${formatNumber(company.stats.totalJobs)} vagas no total`}
        />
        <KpiCard
          label="Equipe"
          value={formatNumber(company.members.length)}
          hint="membros vinculados"
        />
        <KpiCard
          label="MRR atual"
          value={plan ? formatBRL(plan.priceMonthCents) : "—"}
          hint={subscriptionMeta ? `Assinatura: ${subscriptionMeta.label}` : "Sem assinatura ativa"}
        />
      </section>

      <div className="grid gap-gutter-lg xl:grid-cols-12">
        <div className="flex flex-col gap-gutter-lg xl:col-span-8">
          <Panel title="Dados cadastrais">
            <dl className="grid gap-4 sm:grid-cols-2">
              <DetailItem label="Razão social">{company.legalName || "—"}</DetailItem>
              <DetailItem label="Nome fantasia">{company.tradeName || "—"}</DetailItem>
              <DetailItem label="Slug">
                <span className="font-mono text-body-sm">{company.slug || "—"}</span>
              </DetailItem>
              <DetailItem label="CNPJ">
                <span className="font-mono text-body-sm">{company.cnpj || "—"}</span>
              </DetailItem>
              <DetailItem label="Segmento">{company.segment || "—"}</DetailItem>
              <DetailItem label="Porte">{company.size || "—"}</DetailItem>
              <DetailItem label="Site">
                {company.website ? (
                  <a
                    href={
                      /^https?:\/\//i.test(company.website)
                        ? company.website
                        : `https://${company.website}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-dark-primary hover:underline"
                  >
                    {company.website}
                  </a>
                ) : (
                  "—"
                )}
              </DetailItem>
              <DetailItem label="E-mail">
                {company.email ? (
                  <a href={`mailto:${company.email}`} className="text-dark-primary hover:underline">
                    {company.email}
                  </a>
                ) : (
                  "—"
                )}
              </DetailItem>
              <DetailItem label="Telefone">{company.phoneE164 || "—"}</DetailItem>
              <DetailItem label="Criada em">{formatDate(company.createdAt)}</DetailItem>
              <DetailItem label="Verificada em">
                {company.verifiedAt ? formatDate(company.verifiedAt) : "Não verificada"}
              </DetailItem>
              <DetailItem label="ID da empresa">
                <span className="font-mono text-body-sm">{company.id}</span>
              </DetailItem>
              {company.description && (
                <DetailItem label="Descrição" className="sm:col-span-2">
                  {company.description}
                </DetailItem>
              )}
            </dl>
          </Panel>

          <Panel
            title="Plano e assinatura"
            actions={
              <Link href="/admin/assinaturas" className={buttonClasses("subtle")}>
                Ver assinaturas
              </Link>
            }
          >
            {!plan ? (
              <EmptyState
                className="border-0 bg-transparent py-6"
                title="Sem assinatura ativa"
                description="Esta empresa ainda não possui um plano ou assinatura vinculada."
              />
            ) : (
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <DetailItem label="Plano">
                  <span className="font-label text-label-md">{plan.name || "—"}</span>{" "}
                  <span className="font-mono text-body-sm text-dark-on-surface-variant">
                    ({plan.code})
                  </span>
                </DetailItem>
                <DetailItem label="Preço mensal">{formatBRL(plan.priceMonthCents)}</DetailItem>
                <DetailItem label="Status da assinatura">
                  {subscriptionMeta && <StatusBadge meta={subscriptionMeta} />}
                </DetailItem>
                <DetailItem label="Ciclo de cobrança">
                  {plan.billingCycle ? billingCycleLabel(plan.billingCycle) : "—"}
                </DetailItem>
                <DetailItem label="Período atual até">
                  {plan.currentPeriodEnd ? formatDate(plan.currentPeriodEnd) : "—"}
                </DetailItem>
              </dl>
            )}
          </Panel>

          <Panel title="Endereços" description="Locais cadastrados pela empresa">
            {company.addresses.length === 0 ? (
              <p className="font-body text-body-sm text-dark-on-surface-variant">
                Nenhum endereço cadastrado.
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {company.addresses.map((address, index) => (
                  <li
                    key={`${address.label}-${index}`}
                    className="rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3"
                  >
                    <p className="font-label text-label-md text-dark-on-surface">
                      {address.label || `Endereço ${index + 1}`}
                    </p>
                    <p className="mt-1 font-body text-body-sm text-dark-on-surface-variant">
                      {[address.street, address.number].filter(Boolean).join(", ") || "—"}
                    </p>
                    <p className="font-body text-body-sm text-dark-on-surface-variant">
                      {[address.city, address.state].filter(Boolean).join(" / ") || "—"}
                      {address.zipcode ? ` · CEP ${address.zipcode}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Equipe"
            description="Usuários vinculados a esta empresa"
            bodyClassName="p-0"
          >
            {company.members.length === 0 ? (
              <EmptyState
                className="m-gutter-md border-0 bg-transparent"
                title="Nenhum membro vinculado"
                description="Ainda não há usuários associados a esta empresa."
              />
            ) : (
              <TableWrap className="rounded-none border-0" minWidth={520} label="Equipe da empresa">
                <thead>
                  <tr>
                    <Th>Nome</Th>
                    <Th>E-mail</Th>
                    <Th>Papel</Th>
                  </tr>
                </thead>
                <tbody>
                  {company.members.map((member) => (
                    <tr key={member.userId} className="transition-colors hover:bg-dark-surface-container/40">
                      <Td>
                        <Link
                          href={`/admin/usuarios/${member.userId}`}
                          className="font-label text-label-md text-dark-on-surface hover:text-dark-primary hover:underline"
                        >
                          {member.fullName || shortId(member.userId)}
                        </Link>
                      </Td>
                      <Td className="text-dark-on-surface-variant">{member.email || "—"}</Td>
                      <Td>
                        <Badge tone="neutral">{roleLabel(member.role)}</Badge>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-gutter-lg xl:col-span-4">
          <Panel title="Estatísticas" description="Uso acumulado e dos últimos 30 dias">
            <dl className="grid grid-cols-2 gap-gutter-md">
              <div className="rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3">
                <dt className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
                  Vagas ativas
                </dt>
                <dd className="mt-1 font-headline text-headline-sm tabular-nums text-dark-on-surface">
                  {formatNumber(company.stats.activeJobs)}
                </dd>
              </div>
              <div className="rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3">
                <dt className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
                  Total de vagas
                </dt>
                <dd className="mt-1 font-headline text-headline-sm tabular-nums text-dark-on-surface">
                  {formatNumber(company.stats.totalJobs)}
                </dd>
              </div>
              <div className="rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3">
                <dt className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
                  Candidaturas
                </dt>
                <dd className="mt-1 font-headline text-headline-sm tabular-nums text-dark-on-surface">
                  {formatNumber(company.stats.applications)}
                </dd>
              </div>
              <div className="rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3">
                <dt className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
                  Contratações
                </dt>
                <dd className="mt-1 font-headline text-headline-sm tabular-nums text-dark-on-surface">
                  {formatNumber(company.stats.hires)}
                </dd>
              </div>
              <div className="rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3">
                <dt className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
                  Banco de talentos
                </dt>
                <dd className="mt-1 font-headline text-headline-sm tabular-nums text-dark-on-surface">
                  {formatNumber(company.stats.candidatesInTalentPool)}
                </dd>
              </div>
              <div className="rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3">
                <dt className="font-label text-label-sm uppercase tracking-wide text-dark-on-surface-variant">
                  IA (30 dias)
                </dt>
                <dd className="mt-1 font-headline text-headline-sm tabular-nums text-dark-on-surface">
                  {formatNumber(company.stats.aiRuns30d)}
                </dd>
              </div>
            </dl>
          </Panel>

          <Panel
            title="Ações administrativas"
            description="Toda alteração de status é registrada na auditoria."
          >
            <div className="flex flex-col gap-2.5">
              <Link
                href={`/admin/vagas?companyId=${encodeURIComponent(company.id)}`}
                className={buttonClasses("secondary", "md", "w-full")}
              >
                Ver vagas da empresa
              </Link>
              <Link
                href={`/admin/candidaturas?companyId=${encodeURIComponent(company.id)}`}
                className={buttonClasses("secondary", "md", "w-full")}
              >
                Ver candidaturas da empresa
              </Link>
              <AdminButton
                variant={isSuspended ? "primary" : "danger"}
                size="md"
                className="w-full"
                onClick={() => setConfirmOpen(true)}
              >
                {isSuspended ? "Reativar empresa" : "Suspender empresa"}
              </AdminButton>
              <AdminButton
                variant="ghost"
                size="md"
                className="w-full"
                onClick={reload}
                loading={refreshing}
              >
                Recarregar dados
              </AdminButton>
            </div>
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleToggleStatus()}
        title={isSuspended ? "Reativar empresa" : "Suspender empresa"}
        description={
          isSuspended
            ? `Reativar ${displayName}? A empresa voltará a operar normalmente na plataforma.`
            : `Suspender ${displayName}? A empresa ficará bloqueada e as vagas tendem a sair do ar até a reativação.`
        }
        confirmLabel={isSuspended ? "Reativar empresa" : "Suspender empresa"}
        tone={isSuspended ? "primary" : "danger"}
        loading={acting}
      />
    </div>
  );
}
