"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface NotificationPreferencesProps {
  companyId: string;
}

/**
 * TODO: substituir por persistência real quando o backend expor
 * notificationPreferences no CompanyDetail.
 */
const STORAGE_KEY = (companyId: string) => `hb_notif_prefs_${companyId}`;

interface NotifItem {
  key: string;
  title: string;
  description: string;
  email: boolean;
  slack: boolean;
}

const DEFAULTS: NotifItem[] = [
  {
    key: "new_application",
    title: "Nova candidatura recebida",
    description: "Resumo diário ou alerta imediato para candidatos com score ATS acima de 85%.",
    email: true,
    slack: true,
  },
  {
    key: "sla_warning",
    title: "SLA de triagem prestes a vencer (48h)",
    description: "Alerta para recrutadores responsáveis quando houver candidatos aguardando retorno.",
    email: true,
    slack: true,
  },
  {
    key: "scorecard_pending",
    title: "Scorecard de entrevista pendente",
    description: "Lembrete automático 2 horas após o término da entrevista agendada.",
    email: true,
    slack: false,
  },
  {
    key: "offer_response",
    title: "Resposta de carta-proposta",
    description: "Notifica imediatamente o Owner e o RH quando o candidato aceitar ou recusar a proposta.",
    email: true,
    slack: true,
  },
];

export function NotificationPreferences({ companyId }: NotificationPreferencesProps) {
  const [items, setItems] = React.useState<NotifItem[]>(DEFAULTS);
  const [saving, setSaving] = React.useState(false);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    let active = true;

    queueMicrotask(() => {
      if (!active) return;
      try {
        const raw = localStorage.getItem(STORAGE_KEY(companyId));
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) setItems(parsed);
        }
      } catch {
        // ignore
      }
      setLoaded(true);
    });

    return () => { active = false; };
  }, [companyId]);

  function toggle(index: number, channel: "email" | "slack") {
    setItems((prev) =>
      prev.map((it, i) =>
        i === index ? { ...it, [channel]: !it[channel] } : it
      )
    );
  }

  async function handleSave() {
    setSaving(true);
    try {
      localStorage.setItem(STORAGE_KEY(companyId), JSON.stringify(items));
      // TODO: PATCH /api/v1/companies/{id}/notification-preferences quando o backend expor
      toast.success("Preferências de notificação salvas (estado local).");
    } catch {
      toast.error("Não foi possível salvar as preferências.");
    } finally {
      setSaving(false);
    }
  }

  if (!loaded) return null;

  return (
    <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
      <div className="border-b border-light-outline-variant p-gutter-lg">
        <h2 className="font-headline text-headline-sm text-navy-900">
          Preferências de notificações
        </h2>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Escolha os canais de alerta para eventos do funil de recrutamento.
        </p>
      </div>

      <div className="divide-y divide-light-outline-variant">
        {items.map((item, idx) => (
          <div
            key={item.key}
            className="flex flex-wrap items-center justify-between gap-4 px-gutter-lg py-4"
          >
            <div>
              <p className="font-label text-label-md text-navy-900">{item.title}</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {item.description}
              </p>
            </div>
            <div className="flex items-center gap-6">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={item.email}
                  onChange={() => toggle(idx, "email")}
                  className="rounded border-light-outline text-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                />
                <span className="font-label text-label-sm text-navy-900">E-mail</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={item.slack}
                  onChange={() => toggle(idx, "slack")}
                  className="rounded border-light-outline text-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                />
                <span className="font-label text-label-sm text-navy-900">Slack</span>
              </label>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end border-t border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-3">
        <Button type="button" onClick={handleSave} disabled={saving}>
          {saving ? "Salvando..." : "Salvar preferências"}
        </Button>
      </div>
    </section>
  );
}
