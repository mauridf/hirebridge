"use client";

import * as React from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/components/providers/auth-provider";
import {
  listSessions,
  revokeOtherSessions,
  updateMe,
  changePassword,
  getNotificationPreferences,
  updateNotificationPreferences,
  type SessionItem,
  type NotificationPreferences,
} from "@/lib/candidate-api";

export default function ConfiguracoesPage() {
  const { user, logout } = useAuth();

  const [fullName, setFullName] = React.useState(user?.fullName ?? "");
  const [phone, setPhone] = React.useState("");
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [savingPassword, setSavingPassword] = React.useState(false);

  const [sessions, setSessions] = React.useState<SessionItem[]>([]);
  const [prefs, setPrefs] = React.useState<NotificationPreferences>({
    applicationUpdates: true,
    recommendedJobs: true,
    interviewReminders: true,
    digestFrequency: "weekly",
  });
  const [savingPrefs, setSavingPrefs] = React.useState(false);
  const [loadingSessions, setLoadingSessions] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      try {
        const [s, p] = await Promise.all([
          listSessions().catch(() => []),
          getNotificationPreferences(),
        ]);
        setSessions(s);
        setPrefs(p);
      } finally {
        setLoadingSessions(false);
      }
    })();
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateMe({ fullName, phoneE164: phone || undefined });
      toast.success("Dados atualizados.");
    } catch {
      toast.error("Não foi possível salvar os dados.");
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
      toast.success("Senha alterada.");
    } catch {
      toast.error("Não foi possível alterar a senha. Verifique a senha atual.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSavePrefs() {
    setSavingPrefs(true);
    try {
      await updateNotificationPreferences(prefs);
      toast.success("Preferências de notificação salvas.");
    } catch {
      toast.error("Não foi possível salvar as preferências.");
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleRevokeOthers() {
    if (!confirm("Encerrar todas as outras sessões? Você continuará logado neste dispositivo.")) return;
    try {
      await revokeOtherSessions();
      const s = await listSessions().catch(() => []);
      setSessions(s);
      toast.success("Outras sessões encerradas.");
    } catch {
      toast.error("Não foi possível encerrar as sessões.");
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <h2 className="font-headline text-headline-md text-navy-900">Configurações da conta</h2>

      {/* Acesso e segurança */}
      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="border-b border-light-outline-variant pb-3">
          <h3 className="font-headline text-headline-sm text-navy-900">Acesso e segurança</h3>
          <p className="font-body text-body-sm text-light-on-surface-variant">Gerencie seu e-mail principal, senha e proteção em duas etapas.</p>
        </div>

        <div className="divide-y divide-light-outline-variant">
          <div className="flex flex-wrap items-center justify-between gap-4 py-3">
            <div>
              <p className="font-label text-label-md text-navy-900">E-mail de acesso</p>
              <div className="flex items-center gap-2">
                <span className="font-body text-body-md text-light-on-surface-variant">{user?.email}</span>
                <span className="rounded bg-success-bg px-2 py-0.5 font-label text-label-sm text-light-on-surface">Verificado</span>
              </div>
            </div>
            <Button type="button" variant="outline" size="sm" disabled>Alterar e-mail</Button>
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
                <Label htmlFor="currentPassword" className="font-label text-label-sm">Senha atual</Label>
                <Input id="currentPassword" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="newPassword" className="font-label text-label-sm">Nova senha (mín. 10 caracteres)</Label>
                <Input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={savingPassword}>
                {savingPassword ? "Alterando..." : "Redefinir senha"}
              </Button>
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-4 py-3">
            <div>
              <p className="font-label text-label-md text-navy-900">Autenticação em duas etapas (MFA)</p>
              <p className="font-body text-body-sm text-bridge-700">Configure via aplicativo autenticador TOTP.</p>
            </div>
            <Button type="button" variant="outline" size="sm" disabled>Gerenciar 2FA</Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 py-3">
            <div>
              <p className="font-label text-label-md text-navy-900">Sessões conectadas</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {loadingSessions ? "Carregando..." : `${sessions.length} sessão${sessions.length === 1 ? "" : "ões"} ativa${sessions.length === 1 ? "" : "s"}`}
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleRevokeOthers}>
              Encerrar outras sessões
            </Button>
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
            <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(11) 99999-0000" />
          </div>
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={savingProfile}>{savingProfile ? "Salvando..." : "Salvar dados"}</Button>
        </div>
      </form>

      {/* Notificações */}
      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
          <div>
            <h3 className="font-headline text-headline-sm text-navy-900">Notificações e alertas de vagas</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">Defina o que deseja receber por e-mail e push.</p>
          </div>
          <Button type="button" size="sm" onClick={handleSavePrefs} disabled={savingPrefs}>
            {savingPrefs ? "Salvando..." : "Salvar preferências"}
          </Button>
        </div>

        <div className="flex flex-col gap-3">
          <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
            <div>
              <p className="font-label text-label-md text-navy-900">Atualizações das minhas candidaturas</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">Avanços de etapa, feedbacks e convites para entrevista.</p>
            </div>
            <Checkbox checked={prefs.applicationUpdates} onCheckedChange={(v) => setPrefs({ ...prefs, applicationUpdates: v === true })} />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
            <div>
              <p className="font-label text-label-md text-navy-900">Alertas de vagas recomendadas (match ≥ 80%)</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">Resumo semanal com novas vagas alinhadas ao seu perfil.</p>
            </div>
            <Checkbox checked={prefs.recommendedJobs} onCheckedChange={(v) => setPrefs({ ...prefs, recommendedJobs: v === true })} />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
            <div>
              <p className="font-label text-label-md text-navy-900">Lembretes de entrevista agendada</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">Envio automático 24 horas e 1 hora antes do horário marcado.</p>
            </div>
            <Checkbox checked={prefs.interviewReminders} onCheckedChange={(v) => setPrefs({ ...prefs, interviewReminders: v === true })} />
          </label>

          <div className="grid grid-cols-1 gap-gutter-md border-t border-light-outline-variant pt-3 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="notif-freq" className="font-label text-label-sm">Frequência do resumo de vagas</Label>
              <select
                id="notif-freq"
                value={prefs.digestFrequency}
                onChange={(e) => setPrefs({ ...prefs, digestFrequency: e.target.value as NotificationPreferences["digestFrequency"] })}
                className="rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md focus:border-bridge-500 focus:outline-none"
              >
                <option value="daily">Diário</option>
                <option value="weekly">Semanal (segundas-feiras)</option>
                <option value="off">Desativado</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="notif-lang" className="font-label text-label-sm">Idioma da interface</Label>
              <select id="notif-lang" className="rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md focus:border-bridge-500 focus:outline-none">
                <option>Português (Brasil)</option>
                <option>English (US)</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Zona de atenção */}
      <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div>
          <h3 className="font-label text-label-lg text-navy-900">Desativar ou excluir conta</h3>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Você pode pausar sua visibilidade para recrutadores ou solicitar exclusão definitiva pela LGPD.
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <Button type="button" variant="outline" size="sm" onClick={() => toast.info("Pausa de perfil será implementada na E11.6.")}>
            Pausar perfil
          </Button>
          <Button type="button" size="sm" onClick={() => logout()} className="bg-danger-bg text-light-on-surface hover:bg-light-outline-variant">
            Excluir conta
          </Button>
        </div>
      </section>
    </div>
  );
}