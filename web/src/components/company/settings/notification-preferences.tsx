"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  DEFAULT_NOTIFICATION_PREFERENCES,
  type NotificationPreferencesData,
} from "@/lib/company-api";

interface NotificationPreferencesProps {
  companyId: string;
}

type PrefKey = keyof NotificationPreferencesData;

const ITEMS: { key: PrefKey; title: string; description: string }[] = [
  {
    key: "newApplications",
    title: "Novas candidaturas",
    description: "Receba um alerta quando uma nova candidatura for enviada para uma vaga da empresa.",
  },
  {
    key: "stageChanges",
    title: "Mudanças de etapa no pipeline",
    description: "Notifica quando um candidato é movido de etapa ou tem o status alterado.",
  },
  {
    key: "interviewReminders",
    title: "Lembretes de entrevista",
    description: "Lembretes antes das entrevistas agendadas para entrevistadores e recrutadores.",
  },
  {
    key: "weeklyDigest",
    title: "Resumo semanal",
    description: "E-mail semanal com o resumo de candidaturas, entrevistas e propostas da semana.",
  },
];

export function NotificationPreferences({ companyId }: NotificationPreferencesProps) {
  const [prefs, setPrefs] = React.useState<NotificationPreferencesData>(DEFAULT_NOTIFICATION_PREFERENCES);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await getNotificationPreferences(companyId);
      setPrefs(data);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getNotificationPreferences(companyId);
        if (active) {
          setPrefs(data);
          setLoadError(false);
        }
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [companyId]);

  function toggle(key: PrefKey) {
    setSaved(false);
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    try {
      await updateNotificationPreferences(companyId, prefs);
      setSaved(true);
      toast.success("Preferências de notificação salvas.");
    } catch {
      toast.error("Não foi possível salvar as preferências.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Carregando preferências de notificação...
        </p>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="flex flex-col items-start gap-2 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <h2 className="font-headline text-headline-sm text-navy-900">Preferências de notificações</h2>
        <p role="alert" className="font-body text-body-sm text-danger">
          Não foi possível carregar as preferências de notificação.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
          Tentar novamente
        </Button>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
      <div className="border-b border-light-outline-variant p-gutter-lg">
        <h2 className="font-headline text-headline-sm text-navy-900">
          Preferências de notificações
        </h2>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Escolha quais alertas do funil de recrutamento você deseja receber.
        </p>
      </div>

      <div className="divide-y divide-light-outline-variant">
        {ITEMS.map((item) => (
          <div
            key={item.key}
            className="flex flex-wrap items-center justify-between gap-4 px-gutter-lg py-4"
          >
            <div className="max-w-xl">
              <p className="font-label text-label-md text-navy-900">{item.title}</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {item.description}
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={() => toggle(item.key)}
                disabled={saving}
                className="h-4 w-4 rounded border-light-outline text-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
              />
              <span className="font-label text-label-sm text-navy-900">
                {prefs[item.key] ? "Ativado" : "Desativado"}
              </span>
            </label>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-3">
        {saved && (
          <span role="status" className="font-body text-body-sm text-success">
            Preferências salvas.
          </span>
        )}
        <Button type="button" onClick={handleSave} disabled={saving}>
          {saving ? "Salvando..." : "Salvar preferências"}
        </Button>
      </div>
    </section>
  );
}
