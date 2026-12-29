"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Copy, KeyRound, Laptop, Monitor, Smartphone, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/components/providers/auth-provider";
import { ApiException } from "@/lib/api";
import {
  listSessions,
  revokeSession,
  revokeOtherSessions,
  getMe,
  updateMe,
  changePassword,
  setupMfa,
  disableMfa,
  getNotificationPreferences,
  updateNotificationPreferences,
  getProfile,
  setVisibility as setProfileVisibility,
  requestAccountDeletion,
  type SessionItem,
  type NotificationPreferences,
  type MeProfile,
} from "@/lib/candidate-api";

function errorDetail(err: unknown): string | null {
  return err instanceof ApiException ? err.error.detail ?? err.error.title : null;
}

function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

interface DeviceInfo {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

function describeDevice(userAgent?: string): DeviceInfo {
  const ua = userAgent ?? "";
  const lower = ua.toLowerCase();
  const isMobile = /mobile|android|iphone|ipad/.test(lower);
  const icon = isMobile ? Smartphone : /windows|macintosh|linux|cros/.test(lower) ? Laptop : Monitor;

  let browser = "Navegador";
  if (lower.includes("edg/")) browser = "Microsoft Edge";
  else if (lower.includes("chrome/") && !lower.includes("chromium")) browser = "Google Chrome";
  else if (lower.includes("firefox/")) browser = "Firefox";
  else if (lower.includes("safari/") && !lower.includes("chrome")) browser = "Safari";

  let os = "";
  if (lower.includes("windows")) os = "Windows";
  else if (lower.includes("android")) os = "Android";
  else if (/iphone|ipad|ios/.test(lower)) os = "iOS";
  else if (lower.includes("mac os") || lower.includes("macintosh")) os = "macOS";
  else if (lower.includes("linux")) os = "Linux";

  const label = os ? `${browser} em ${os}` : browser;
  return { label: ua ? label : "Dispositivo desconhecido", icon };
}

export default function ConfiguracoesPage() {
  const { user, logout } = useAuth();

  const [me, setMe] = React.useState<MeProfile | null>(null);
  const [fullName, setFullName] = React.useState(user?.fullName ?? "");
  const [phone, setPhone] = React.useState("");
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [savingPassword, setSavingPassword] = React.useState(false);

  const [sessions, setSessions] = React.useState<SessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = React.useState(true);
  const [sessionsError, setSessionsError] = React.useState<string | null>(null);
  const [revokingId, setRevokingId] = React.useState<string | null>(null);
  const [revokingOthers, setRevokingOthers] = React.useState(false);

  const [prefs, setPrefs] = React.useState<NotificationPreferences>({
    applicationUpdates: true,
    recommendedJobs: true,
    interviewReminders: true,
    digestFrequency: "weekly",
  });
  const [prefsError, setPrefsError] = React.useState<string | null>(null);
  const [savingPrefs, setSavingPrefs] = React.useState(false);

  // Visibilidade do perfil ("Pausar perfil")
  const [visibility, setVisibility] = React.useState<string | null>(null);
  const [togglingVisibility, setTogglingVisibility] = React.useState(false);

  // MFA
  const [mfaEnabled, setMfaEnabled] = React.useState<boolean | null>(null);
  const [mfaSetup, setMfaSetup] = React.useState<{ secret: string; qrCodeUri: string } | null>(null);
  const [settingUpMfa, setSettingUpMfa] = React.useState(false);
  const [disableMfaOpen, setDisableMfaOpen] = React.useState(false);
  const [mfaPassword, setMfaPassword] = React.useState("");
  const [disablingMfa, setDisablingMfa] = React.useState(false);

  // Exclusão de conta
  const [deletingAccount, setDeletingAccount] = React.useState(false);
  const [deletionRequestId, setDeletionRequestId] = React.useState<string | null>(null);

  const loadSessions = React.useCallback(async () => {
    setLoadingSessions(true);
    setSessionsError(null);
    try {
      const s = await listSessions();
      setSessions(s);
    } catch {
      setSessions([]);
      setSessionsError("Não foi possível carregar suas sessões.");
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  const loadMe = React.useCallback(async () => {
    try {
      const m = await getMe();
      setMe(m);
      setFullName(m.fullName);
      setPhone(m.phoneE164 ?? "");
      setMfaEnabled(m.mfaEnabled);
    } catch {
      // mantém dados do AuthProvider como fallback
      setMfaEnabled((prev) => prev ?? false);
    }
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSessions();
      void loadMe();
      (async () => {
        try {
          const p = await getNotificationPreferences();
          setPrefs(p);
          setPrefsError(null);
        } catch {
          setPrefsError("Não foi possível carregar suas preferências de notificação.");
        }
        try {
          const profile = await getProfile();
          setVisibility(profile.visibility);
        } catch {
          setVisibility(null);
        }
      })();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSessions, loadMe]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error("Informe seu nome completo.");
      return;
    }
    setSavingProfile(true);
    try {
      await updateMe({ fullName: fullName.trim(), phoneE164: phone.trim() || undefined });
      await loadMe();
      toast.success("Dados atualizados.");
    } catch (err) {
      toast.error(errorDetail(err) ?? "Não foi possível salvar os dados.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 10) {
      toast.error("A nova senha deve ter no mínimo 10 caracteres.");
      return;
    }
    setSavingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Senha alterada. As outras sessões foram encerradas por segurança.");
      void loadSessions();
    } catch (err) {
      toast.error(errorDetail(err) ?? "Não foi possível alterar a senha. Verifique a senha atual.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSavePrefs() {
    setSavingPrefs(true);
    try {
      await updateNotificationPreferences(prefs);
      toast.success("Preferências de notificação salvas.");
    } catch (err) {
      toast.error(errorDetail(err) ?? "Não foi possível salvar as preferências.");
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleRevokeOne(session: SessionItem) {
    setRevokingId(session.id);
    try {
      await revokeSession(session.id);
      await loadSessions();
      toast.success("Sessão encerrada.");
    } catch (err) {
      toast.error(errorDetail(err) ?? "Não foi possível encerrar a sessão.");
    } finally {
      setRevokingId(null);
    }
  }

  async function handleRevokeOthers() {
    if (!confirm("Encerrar todas as outras sessões? Você continuará logado neste dispositivo.")) return;
    setRevokingOthers(true);
    try {
      await revokeOtherSessions();
      await loadSessions();
      toast.success("Outras sessões encerradas.");
    } catch (err) {
      toast.error(errorDetail(err) ?? "Não foi possível encerrar as sessões.");
    } finally {
      setRevokingOthers(false);
    }
  }

  async function handleTogglePause() {
    if (!visibility) return;
    const isPaused = visibility === "private";
    const next = isPaused ? "public" : "private";
    setTogglingVisibility(true);
    try {
      await setProfileVisibility(next);
      setVisibility(next);
      toast.success(
        next === "private"
          ? "Perfil pausado: empresas não encontram você nas buscas."
          : "Perfil reativado: visível para recrutadores nas buscas."
      );
    } catch (err) {
      toast.error(errorDetail(err) ?? "Não foi possível atualizar a visibilidade do perfil.");
    } finally {
      setTogglingVisibility(false);
    }
  }

  async function handleSetupMfa() {
    setSettingUpMfa(true);
    try {
      const setup = await setupMfa();
      setMfaSetup(setup);
      setMfaEnabled(true);
      toast.success("2FA ativado. Guarde a chave secreta em local seguro.");
    } catch (err) {
      toast.error(errorDetail(err) ?? "Não foi possível configurar a autenticação em duas etapas.");
    } finally {
      setSettingUpMfa(false);
    }
  }

  async function handleDisableMfa(e: React.FormEvent) {
    e.preventDefault();
    if (!mfaPassword) {
      toast.error("Informe sua senha atual para desativar o 2FA.");
      return;
    }
    setDisablingMfa(true);
    try {
      await disableMfa(mfaPassword);
      setMfaPassword("");
      setDisableMfaOpen(false);
      setMfaEnabled(false);
      setMfaSetup(null);
      await loadMe();
      toast.success("Autenticação em duas etapas desativada.");
    } catch (err) {
      toast.error(errorDetail(err) ?? "Não foi possível desativar o 2FA. Verifique a senha.");
    } finally {
      setDisablingMfa(false);
    }
  }

  async function handleCopySecret() {
    if (!mfaSetup) return;
    try {
      await navigator.clipboard.writeText(mfaSetup.secret);
      toast.success("Chave secreta copiada.");
    } catch {
      toast.error("Não foi possível copiar. Selecione a chave manualmente.");
    }
  }

  async function handleDeleteAccount() {
    if (
      !confirm(
        "Tem certeza que deseja excluir sua conta? Seus dados serão anonimizados em até 15 dias úteis, conforme a LGPD. Esta ação não pode ser desfeita."
      )
    ) {
      return;
    }
    setDeletingAccount(true);
    try {
      const res = await requestAccountDeletion();
      setDeletionRequestId(res.requestId);
      toast.success("Solicitação de exclusão registrada. Você receberá uma confirmação por e-mail.");
    } catch (err) {
      toast.error(errorDetail(err) ?? "Não foi possível solicitar a exclusão da conta.");
    } finally {
      setDeletingAccount(false);
    }
  }

  const isPaused = visibility === "private";
  const displayEmail = me?.email ?? user?.email ?? "";

  return (
    <div className="flex flex-col gap-gutter-lg">
      <h2 className="font-headline text-headline-md text-navy-900">Configurações da conta</h2>

      {/* Acesso e segurança */}
      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="border-b border-light-outline-variant pb-3">
          <h3 className="font-headline text-headline-sm text-navy-900">Acesso e segurança</h3>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Gerencie seu e-mail principal, senha e proteção em duas etapas.
          </p>
        </div>

        <div className="divide-y divide-light-outline-variant">
          <div className="flex flex-wrap items-center justify-between gap-4 py-3">
            <div>
              <p className="font-label text-label-md text-navy-900">E-mail de acesso</p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-body text-body-md text-light-on-surface-variant">{displayEmail}</span>
                {me?.emailVerified !== false ? (
                  <span className="rounded bg-success-bg px-2 py-0.5 font-label text-label-sm text-light-on-surface">
                    Verificado
                  </span>
                ) : (
                  <span className="rounded bg-warning-bg px-2 py-0.5 font-label text-label-sm text-light-on-surface">
                    Não verificado
                  </span>
                )}
              </div>
              <p id="email-change-note" className="mt-1 font-body text-body-sm text-light-on-surface-variant">
                A alteração de e-mail está disponível em breve. Fale com o suporte pelo e-mail{" "}
                <a href="mailto:suporte@hirebridge.com.br" className="text-bridge-700 underline">
                  suporte@hirebridge.com.br
                </a>
                .
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled
              aria-describedby="email-change-note"
              title="Alteração de e-mail disponível em breve"
            >
              Alterar e-mail (em breve)
            </Button>
          </div>

          <form onSubmit={handleChangePassword} className="flex flex-col gap-3 py-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-label text-label-md text-navy-900">Senha</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">Altere sua senha periodicamente.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="currentPassword" className="font-label text-label-sm">
                  Senha atual
                </Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="newPassword" className="font-label text-label-sm">
                  Nova senha (mín. 10 caracteres)
                </Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={10}
                  autoComplete="new-password"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={savingPassword}>
                {savingPassword ? "Alterando..." : "Redefinir senha"}
              </Button>
            </div>
          </form>

          {/* MFA */}
          <div className="flex flex-col gap-3 py-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-primary-container text-light-on-primary-container">
                  <KeyRound className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-label text-label-md text-navy-900">
                    Autenticação em duas etapas (MFA){" "}
                    {mfaEnabled !== null && (
                      <span
                        className={`ml-1 rounded px-2 py-0.5 font-label text-label-sm ${
                          mfaEnabled ? "bg-success-bg text-light-on-surface" : "bg-light-surface-container text-light-on-surface-variant"
                        }`}
                      >
                        {mfaEnabled ? "Ativada" : "Desativada"}
                      </span>
                    )}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Proteja seu acesso com um aplicativo autenticador TOTP (Google Authenticator, Authy, 1Password).
                  </p>
                </div>
              </div>
              {mfaEnabled === null ? (
                <span className="font-body text-body-sm text-light-on-surface-variant">Carregando...</span>
              ) : mfaEnabled ? (
                !disableMfaOpen && (
                  <Button type="button" variant="outline" size="sm" onClick={() => setDisableMfaOpen(true)}>
                    Desativar 2FA
                  </Button>
                )
              ) : (
                <Button type="button" variant="outline" size="sm" onClick={handleSetupMfa} disabled={settingUpMfa}>
                  {settingUpMfa ? "Configurando..." : "Ativar 2FA"}
                </Button>
              )}
            </div>

            {mfaSetup && (
              <div className="flex flex-col gap-3 rounded border border-bridge-500 bg-light-primary-container/30 p-4">
                <p className="font-label text-label-md text-navy-900">
                  Configure seu aplicativo autenticador
                </p>
                <ol className="list-decimal space-y-1 pl-5 font-body text-body-sm text-light-on-surface">
                  <li>Abra o aplicativo autenticador e escolha adicionar uma conta manualmente.</li>
                  <li>
                    Informe a chave secreta abaixo (ou abra o link <code className="font-mono">otpauth://</code> no
                    dispositivo):
                  </li>
                </ol>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="select-all rounded border border-light-outline bg-light-surface px-3 py-2 font-mono text-mono-md tracking-wider text-navy-900">
                    {mfaSetup.secret}
                  </code>
                  <Button type="button" variant="outline" size="sm" onClick={handleCopySecret}>
                    <Copy className="h-4 w-4" /> Copiar chave
                  </Button>
                  <a
                    href={mfaSetup.qrCodeUri}
                    className="font-label text-label-md text-bridge-700 hover:underline"
                  >
                    Abrir link otpauth
                  </a>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Guarde esta chave em local seguro. No próximo login será solicitado o código de 6 dígitos gerado
                  pelo aplicativo. Se perder o dispositivo, use &ldquo;Desativar 2FA&rdquo; com sua senha.
                </p>
                <div>
                  <Button type="button" variant="outline" size="sm" onClick={() => setMfaSetup(null)}>
                    Concluir
                  </Button>
                </div>
              </div>
            )}

            {disableMfaOpen && (
              <form
                onSubmit={handleDisableMfa}
                aria-label="Desativar autenticação em duas etapas"
                className="flex flex-col gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-4"
              >
                <p className="font-body text-body-sm text-light-on-surface">
                  Confirme sua senha atual para desativar o 2FA.
                </p>
                <div className="flex flex-col gap-1.5 sm:max-w-sm">
                  <Label htmlFor="mfa-password" className="font-label text-label-sm">
                    Senha atual
                  </Label>
                  <Input
                    id="mfa-password"
                    type="password"
                    value={mfaPassword}
                    onChange={(e) => setMfaPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button type="submit" size="sm" variant="outline" disabled={disablingMfa} className="border-danger text-danger">
                    {disablingMfa ? "Desativando..." : "Confirmar desativação"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setDisableMfaOpen(false);
                      setMfaPassword("");
                    }}
                    disabled={disablingMfa}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Sessões */}
          <div className="flex flex-col gap-3 py-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-label text-label-md text-navy-900">Sessões conectadas</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {loadingSessions
                    ? "Carregando..."
                    : `${sessions.length} sessão${sessions.length === 1 ? "" : "ões"} ativa${sessions.length === 1 ? "" : "s"}`}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRevokeOthers}
                disabled={revokingOthers || loadingSessions || sessions.filter((s) => !s.current).length === 0}
              >
                {revokingOthers ? "Encerrando..." : "Sair de outros dispositivos"}
              </Button>
            </div>

            {sessionsError && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-danger bg-danger-bg/20 p-3">
                <p className="font-body text-body-sm text-light-on-surface">{sessionsError}</p>
                <Button type="button" variant="outline" size="sm" onClick={() => void loadSessions()}>
                  Tentar novamente
                </Button>
              </div>
            )}

            {!loadingSessions && !sessionsError && sessions.length === 0 && (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Nenhuma sessão ativa encontrada.
              </p>
            )}

            {!loadingSessions && sessions.length > 0 && (
              <ul className="flex flex-col gap-2">
                {sessions.map((s) => {
                  const device = describeDevice(s.userAgent);
                  const Icon = device.icon;
                  return (
                    <li
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded border border-light-outline-variant bg-light-surface p-3.5"
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-surface-container text-light-on-surface-variant">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="flex flex-col gap-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-title text-title-md text-navy-900">{device.label}</span>
                            {s.current && (
                              <span className="rounded-full bg-success-bg px-2 py-0.5 font-label text-label-sm text-light-on-surface">
                                Sessão atual
                              </span>
                            )}
                          </div>
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            IP: {s.ip || "—"} · Iniciada em {formatDateTime(s.createdAt)}
                            {s.lastUsedAt ? ` · Último uso em ${formatDateTime(s.lastUsedAt)}` : ""}
                          </span>
                          {s.userAgent && (
                            <span className="max-w-xl truncate font-body text-body-sm text-light-on-surface-variant" title={s.userAgent}>
                              {s.userAgent}
                            </span>
                          )}
                        </div>
                      </div>
                      {!s.current && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleRevokeOne(s)}
                          disabled={revokingId === s.id}
                        >
                          {revokingId === s.id ? "Encerrando..." : "Encerrar"}
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Dados da conta */}
      <form onSubmit={handleSaveProfile} className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="border-b border-light-outline-variant pb-3">
          <h3 className="font-headline text-headline-sm text-navy-900">Dados da conta</h3>
          <p className="font-body text-body-sm text-light-on-surface-variant">Nome e telefone de contato.</p>
        </div>
        <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fullName">Nome completo</Label>
            <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="phone">Telefone (WhatsApp)</Label>
            <Input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+5511999990000"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={savingProfile}>
            {savingProfile ? "Salvando..." : "Salvar dados"}
          </Button>
        </div>
      </form>

      {/* Notificações */}
      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
          <div>
            <h3 className="font-headline text-headline-sm text-navy-900">Notificações e alertas de vagas</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Defina o que deseja receber por e-mail.
            </p>
          </div>
          <Button type="button" size="sm" onClick={handleSavePrefs} disabled={savingPrefs}>
            {savingPrefs ? "Salvando..." : "Salvar preferências"}
          </Button>
        </div>

        {prefsError && (
          <p role="alert" className="rounded border border-danger bg-danger-bg/20 p-3 font-body text-body-sm text-light-on-surface">
            {prefsError}
          </p>
        )}

        <div className="flex flex-col gap-3">
          <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
            <div>
              <p className="font-label text-label-md text-navy-900">Atualizações das minhas candidaturas</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Avanços de etapa, feedbacks e convites para entrevista.
              </p>
            </div>
            <Checkbox
              checked={prefs.applicationUpdates}
              onCheckedChange={(v) => setPrefs({ ...prefs, applicationUpdates: v === true })}
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
            <div>
              <p className="font-label text-label-md text-navy-900">Alertas de vagas recomendadas</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Novas vagas alinhadas ao seu perfil.
              </p>
            </div>
            <Checkbox
              checked={prefs.recommendedJobs}
              onCheckedChange={(v) => setPrefs({ ...prefs, recommendedJobs: v === true })}
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
            <div>
              <p className="font-label text-label-md text-navy-900">Lembretes de entrevista agendada</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Envio automático 24 horas e 1 hora antes do horário marcado.
              </p>
            </div>
            <Checkbox
              checked={prefs.interviewReminders}
              onCheckedChange={(v) => setPrefs({ ...prefs, interviewReminders: v === true })}
            />
          </label>

          <div className="grid grid-cols-1 gap-gutter-md border-t border-light-outline-variant pt-3 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="notif-freq" className="font-label text-label-sm">
                Frequência do resumo de vagas
              </Label>
              <select
                id="notif-freq"
                value={prefs.digestFrequency}
                onChange={(e) =>
                  setPrefs({ ...prefs, digestFrequency: e.target.value as NotificationPreferences["digestFrequency"] })
                }
                className="rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md focus:border-bridge-500 focus:outline-none"
              >
                <option value="daily">Diário</option>
                <option value="weekly">Semanal</option>
                <option value="off">Desativado</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Zona de atenção */}
      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h3 className="font-label text-label-lg text-navy-900">Desativar ou excluir conta</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Você pode pausar sua visibilidade para recrutadores ou solicitar exclusão definitiva pela LGPD.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleTogglePause}
              disabled={togglingVisibility || visibility === null}
              title={
                visibility === null
                  ? "Visibilidade indisponível no momento"
                  : isPaused
                    ? "Voltar a aparecer para recrutadores"
                    : "Ficar invisível para recrutadores"
              }
            >
              {togglingVisibility ? "Atualizando..." : isPaused ? "Reativar perfil" : "Pausar perfil"}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleDeleteAccount}
              disabled={deletingAccount || deletionRequestId !== null}
              className="bg-danger-bg text-light-on-surface hover:bg-light-outline-variant"
            >
              <Trash2 className="h-4 w-4" /> {deletingAccount ? "Solicitando..." : "Excluir conta"}
            </Button>
          </div>
        </div>

        {visibility !== null && (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Status atual:{" "}
            <strong className="text-light-on-surface">
              {isPaused
                ? "Perfil pausado (privado)"
                : visibility === "public"
                  ? "Perfil visível para recrutadores (público)"
                  : "Visível apenas para empresas onde você se candidatou"}
            </strong>
            . Ajuste as opções completas em{" "}
            <Link href="/app/perfil/privacidade" className="text-bridge-700 hover:underline">
              Privacidade do perfil
            </Link>
            .
          </p>
        )}

        {deletionRequestId && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger bg-danger-bg/20 p-4"
          >
            <div className="flex flex-col gap-1">
              <p className="font-label text-label-md text-navy-900">Solicitação de exclusão registrada</p>
              <p className="font-body text-body-sm text-light-on-surface">
                Protocolo <span className="font-mono">{deletionRequestId}</span>. Seus dados serão anonimizados em
                até 15 dias úteis, conforme a LGPD. Você receberá uma confirmação por e-mail.
              </p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => void logout()}>
              Sair da conta agora
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
