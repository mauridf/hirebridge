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
  PageSkeleton,
  Panel,
  StatusBadge,
  TableWrap,
  Td,
  Th,
  buttonClasses,
} from "@/components/admin/admin-ui";
import { getErrorMessage, useAdminData } from "@/components/admin/hooks";
import { useAuth } from "@/components/providers/auth-provider";
import {
  formatDate,
  formatDateTime,
  formatRelative,
  getAdminUser,
  initials,
  lgpdProtocol,
  lgpdStatusMeta,
  lgpdTypeLabel,
  roleLabel,
  setAdminUserStatus,
  shortId,
  titleCaseKey,
  userStatusMeta,
  type AdminUserStatusAction,
} from "@/lib/admin-api";

function membershipStatusMeta(status: string) {
  switch (status.trim().toLowerCase()) {
    case "active":
      return { label: "Ativo", tone: "success" as const };
    case "suspended":
      return { label: "Suspenso", tone: "danger" as const };
    case "invited":
      return { label: "Convidado", tone: "warning" as const };
    case "removed":
      return { label: "Removido", tone: "neutral" as const };
    default:
      return { label: titleCaseKey(status), tone: "neutral" as const };
  }
}

export default function AdminUsuarioDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user: currentUser } = useAuth();

  const { data: account, loading, refreshing, error, reload } = useAdminData(
    () => getAdminUser(id),
    [id]
  );

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [acting, setActing] = React.useState(false);

  const isSuspended = (account?.status ?? "").trim().toLowerCase() === "suspended";
  const nextStatus: AdminUserStatusAction = isSuspended ? "active" : "suspended";
  const isSelf = currentUser?.id === account?.id;

  const handleToggleStatus = async () => {
    setActing(true);
    try {
      await setAdminUserStatus(id, nextStatus);
      toast.success(
        nextStatus === "suspended"
          ? "Usuário suspenso com sucesso."
          : "Usuário reativado com sucesso."
      );
      setConfirmOpen(false);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setActing(false);
    }
  };

  if (loading && !account) {
    return <PageSkeleton cards={4} />;
  }

  if (error && !account) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <AdminPageHeader
          title="Detalhe do usuário"
          breadcrumb={{ href: "/admin/usuarios", label: "Usuários" }}
        />
        <ErrorState message={error} onRetry={reload} />
      </div>
    );
  }

  if (!account) return null;

  const displayName = account.fullName || account.email || shortId(account.id);
  const activeSessions = account.sessions.filter((session) => session.active).length;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        breadcrumb={{ href: "/admin/usuarios", label: "Usuários" }}
        title={displayName}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{account.email || "—"}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-body-sm">ID {account.id}</span>
          </span>
        }
        meta={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge meta={userStatusMeta(account.status)} />
            {account.isSuperAdmin && <Badge tone="teal">SuperAdmin</Badge>}
            <Badge tone={account.mfaEnabled ? "success" : "neutral"}>
              {account.mfaEnabled ? "MFA ativo" : "MFA desativado"}
            </Badge>
            <Badge tone={account.emailVerified ? "success" : "warning"}>
              {account.emailVerified ? "E-mail verificado" : "E-mail não verificado"}
            </Badge>
          </span>
        }
        actions={
          <>
            <AdminButton variant="ghost" onClick={reload} loading={refreshing}>
              Atualizar
            </AdminButton>
            <AdminButton
              variant={isSuspended ? "primary" : "danger"}
              disabled={isSelf}
              title={
                isSelf ? "Você não pode alterar o status da própria conta." : undefined
              }
              onClick={() => setConfirmOpen(true)}
            >
              {isSuspended ? "Reativar conta" : "Suspender conta"}
            </AdminButton>
          </>
        }
      />

      {error && (
        <InfoBanner tone="warning">
          Não foi possível atualizar os dados do usuário: {error}
        </InfoBanner>
      )}

      {isSelf && (
        <InfoBanner tone="info">
          Esta é a sua própria conta. Por segurança, a alteração de status está desabilitada.
        </InfoBanner>
      )}

      <div className="grid gap-gutter-lg xl:grid-cols-12">
        <div className="flex flex-col gap-gutter-lg xl:col-span-8">
          <Panel title="Perfil">
            <div className="mb-5 flex items-center gap-3">
              <span
                className="flex size-12 shrink-0 items-center justify-center rounded-full bg-dark-surface-container-high font-headline text-title-lg text-dark-on-surface"
                aria-hidden="true"
              >
                {initials(displayName)}
              </span>
              <div className="min-w-0">
                <p className="font-headline text-title-lg text-dark-on-surface">{displayName}</p>
                {primaryRoleLabel(account) && (
                  <p className="font-body text-body-sm text-dark-on-surface-variant">
                    {primaryRoleLabel(account)}
                  </p>
                )}
              </div>
            </div>
            <dl className="grid gap-4 sm:grid-cols-2">
              <DetailItem label="ID do usuário">
                <span className="font-mono text-body-sm">{account.id}</span>
              </DetailItem>
              <DetailItem label="E-mail">
                {account.email ? (
                  <a href={`mailto:${account.email}`} className="text-dark-primary hover:underline">
                    {account.email}
                  </a>
                ) : (
                  "—"
                )}
              </DetailItem>
              <DetailItem label="Telefone">{account.phoneE164 || "—"}</DetailItem>
              <DetailItem label="Status">{userStatusMeta(account.status).label}</DetailItem>
              <DetailItem label="SuperAdmin">{account.isSuperAdmin ? "Sim" : "Não"}</DetailItem>
              <DetailItem label="MFA">{account.mfaEnabled ? "Ativo (TOTP)" : "Desativado"}</DetailItem>
              <DetailItem label="E-mail verificado">
                {account.emailVerified ? "Sim" : "Não"}
              </DetailItem>
              <DetailItem label="Cadastro">{formatDateTime(account.createdAt)}</DetailItem>
              <DetailItem label="Último acesso">
                {account.lastLoginAt
                  ? `${formatDateTime(account.lastLoginAt)} (${formatRelative(account.lastLoginAt)})`
                  : "Nunca acessou"}
              </DetailItem>
            </dl>
          </Panel>

          <Panel
            title="Empresas e papéis vinculados"
            description={`${account.memberships.length} vínculo(s)`}
            bodyClassName="p-0"
          >
            {account.memberships.length === 0 ? (
              <EmptyState
                className="m-gutter-md border-0 bg-transparent"
                title="Nenhum vínculo com empresas"
                description="Este usuário não possui vínculo ativo com empresas da plataforma."
              />
            ) : (
              <TableWrap className="rounded-none border-0" minWidth={600} label="Vínculos com empresas">
                <thead>
                  <tr>
                    <Th>Empresa</Th>
                    <Th>Papel</Th>
                    <Th>Status</Th>
                    <Th>Ação</Th>
                  </tr>
                </thead>
                <tbody>
                  {account.memberships.map((membership) => (
                    <tr
                      key={`${membership.companyId}-${membership.role}`}
                      className="transition-colors hover:bg-dark-surface-container/40"
                    >
                      <Td>
                        <Link
                          href={`/admin/empresas/${membership.companyId}`}
                          className="font-label text-label-md text-dark-on-surface hover:text-dark-primary hover:underline"
                        >
                          {membership.companyName || shortId(membership.companyId)}
                        </Link>
                      </Td>
                      <Td>
                        <Badge tone="neutral">{roleLabel(membership.role)}</Badge>
                      </Td>
                      <Td>
                        <StatusBadge meta={membershipStatusMeta(membership.status)} />
                      </Td>
                      <Td>
                        <Link
                          href={`/admin/empresas/${membership.companyId}`}
                          className={buttonClasses("secondary")}
                        >
                          Abrir empresa
                        </Link>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Panel>

          <Panel
            title="Sessões"
            description={`${account.sessions.length} sessão(ões) · ${activeSessions} ativa(s)`}
            bodyClassName="p-0"
          >
            {account.sessions.length === 0 ? (
              <EmptyState
                className="m-gutter-md border-0 bg-transparent"
                title="Nenhuma sessão registrada"
                description="Não há sessões de autenticação para este usuário."
              />
            ) : (
              <TableWrap className="rounded-none border-0" minWidth={820} label="Sessões do usuário">
                <thead>
                  <tr>
                    <Th>Dispositivo / User agent</Th>
                    <Th>IP</Th>
                    <Th>Criada em</Th>
                    <Th>Último uso</Th>
                    <Th>Expira em</Th>
                    <Th>Ativa</Th>
                  </tr>
                </thead>
                <tbody>
                  {account.sessions.map((session) => (
                    <tr
                      key={session.id}
                      className="transition-colors hover:bg-dark-surface-container/40"
                    >
                      <Td>
                        <span
                          className="block max-w-[260px] truncate font-mono text-body-sm text-dark-on-surface"
                          title={session.userAgent || undefined}
                        >
                          {session.userAgent || "—"}
                        </span>
                      </Td>
                      <Td className="whitespace-nowrap font-mono text-body-sm">
                        {session.ip || "—"}
                      </Td>
                      <Td className="whitespace-nowrap">{formatDateTime(session.createdAt)}</Td>
                      <Td className="whitespace-nowrap" title={session.lastUsedAt || undefined}>
                        {formatRelative(session.lastUsedAt)}
                      </Td>
                      <Td className="whitespace-nowrap">{formatDateTime(session.expiresAt)}</Td>
                      <Td>
                        <Badge tone={session.active ? "success" : "neutral"}>
                          {session.active ? "Ativa" : "Encerrada"}
                        </Badge>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-gutter-lg xl:col-span-4">
          <Panel title="Consentimentos LGPD" description="Aceites registrados com versão">
            {account.consents.length === 0 ? (
              <p className="font-body text-body-sm text-dark-on-surface-variant">
                Nenhum consentimento registrado.
              </p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {account.consents.map((consent, index) => (
                  <li
                    key={`${consent.type}-${consent.version}-${index}`}
                    className="flex items-start justify-between gap-3 rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3"
                  >
                    <div className="min-w-0">
                      <p className="font-label text-label-md text-dark-on-surface">
                        {titleCaseKey(consent.type)}
                      </p>
                      <p className="font-body text-body-sm text-dark-on-surface-variant">
                        Versão {consent.version || "—"} · {formatDate(consent.createdAt)}
                      </p>
                    </div>
                    <Badge tone={consent.granted ? "success" : "danger"}>
                      {consent.granted ? "Aceito" : "Recusado"}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Solicitações LGPD"
            description="Pedidos do titular vinculados a este usuário"
            actions={
              <Link href="/admin/lgpd" className={buttonClasses("subtle")}>
                Ver fila LGPD
              </Link>
            }
          >
            {account.lgpdRequests.length === 0 ? (
              <p className="font-body text-body-sm text-dark-on-surface-variant">
                Nenhuma solicitação LGPD para este usuário.
              </p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {account.lgpdRequests.map((request) => (
                  <li
                    key={request.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-body-sm text-dark-on-surface">
                        {lgpdProtocol(request)}
                      </p>
                      <p className="font-body text-body-sm text-dark-on-surface-variant">
                        {lgpdTypeLabel(request.type)} · {formatDate(request.requestedAt)}
                      </p>
                    </div>
                    <StatusBadge meta={lgpdStatusMeta(request.status)} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => {
          if (!acting) setConfirmOpen(false);
        }}
        onConfirm={() => void handleToggleStatus()}
        title={isSuspended ? "Reativar conta" : "Suspender conta"}
        description={
          isSuspended
            ? `Reativar a conta de ${displayName}? O usuário voltará a acessar a plataforma.`
            : `Suspender a conta de ${displayName}? O usuário perderá o acesso à plataforma até a reativação.`
        }
        confirmLabel={isSuspended ? "Reativar conta" : "Suspender conta"}
        tone={isSuspended ? "primary" : "danger"}
        loading={acting}
      />
    </div>
  );
}

function primaryRoleLabel(account: {
  isSuperAdmin: boolean;
  memberships: { role: string; companyName: string }[];
}): string | null {
  if (account.isSuperAdmin) return "SuperAdmin da plataforma";
  const first = account.memberships[0];
  if (!first) return null;
  return `${roleLabel(first.role)}${first.companyName ? ` · ${first.companyName}` : ""}`;
}
