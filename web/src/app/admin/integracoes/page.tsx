"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  AdminButton,
  AdminPageHeader,
  EmptyState,
  ErrorState,
  Field,
  InfoBanner,
  PageSkeleton,
  Panel,
  ToggleSwitch,
  adminInputClasses,
} from "@/components/admin/admin-ui";
import { getErrorMessage, useAdminData } from "@/components/admin/hooks";
import {
  formatDateTime,
  listAdminSettings,
  updateAdminSetting,
  type AdminSetting,
} from "@/lib/admin-api";

const SETTING_KEY = "global_integrations";
const SETTING_DESCRIPTION = "Webhooks e integrações globais da plataforma";

const EVENT_SUGGESTIONS = [
  "application.created",
  "candidate.stage_changed",
  "offer.accepted",
  "interview.scheduled",
  "payment.confirmed",
  "company.created",
  "job.published",
  "job.moderation",
];

interface WebhookDraft {
  id: string;
  url: string;
  eventsText: string;
  active: boolean;
}

interface IntegrationDraft {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
}

interface IntegrationsDraft {
  webhooks: WebhookDraft[];
  integrations: IntegrationDraft[];
}

const DEFAULT_INTEGRATIONS: IntegrationDraft[] = [
  {
    key: "asaas",
    name: "Asaas Pagamentos",
    description: "Cobranças, assinaturas e conciliação de faturas.",
    enabled: true,
  },
  {
    key: "openai",
    name: "OpenAI API",
    description: "Análise de currículo, matching e geração de textos com IA.",
    enabled: true,
  },
  {
    key: "resend",
    name: "Resend E-mail",
    description: "Envio de e-mails transacionais e notificações.",
    enabled: true,
  },
  {
    key: "google_calendar",
    name: "Google Calendar",
    description: "Sincronização de entrevistas e agenda.",
    enabled: false,
  },
];

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `wh-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `wh-${Math.random().toString(36).slice(2, 10)}`;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function parseDraft(raw: string | null | undefined): IntegrationsDraft {
  let parsed: unknown = null;
  if (raw) {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
  }
  const root = asRecord(parsed);

  const webhooks: WebhookDraft[] = [];
  if (Array.isArray(root.webhooks)) {
    root.webhooks.forEach((entry, index) => {
      if (typeof entry === "string") {
        webhooks.push({ id: `wh-${index + 1}`, url: entry, eventsText: "", active: true });
        return;
      }
      const item = asRecord(entry);
      const eventsValue = item.events;
      const eventsText = Array.isArray(eventsValue)
        ? eventsValue.map((value) => String(value)).join(", ")
        : typeof eventsValue === "string"
          ? eventsValue
          : "";
      webhooks.push({
        id: typeof item.id === "string" && item.id ? item.id : `wh-${index + 1}`,
        url: typeof item.url === "string" ? item.url : "",
        eventsText,
        active: item.active === undefined ? true : Boolean(item.active),
      });
    });
  }

  const integrations: IntegrationDraft[] = [];
  const mergeIntegration = (key: string, enabled: boolean, name?: string, description?: string) => {
    const fallback = DEFAULT_INTEGRATIONS.find((item) => item.key === key);
    integrations.push({
      key,
      name: name || fallback?.name || key,
      description: description || fallback?.description || "",
      enabled,
    });
  };

  const rawIntegrations = root.integrations;
  if (Array.isArray(rawIntegrations)) {
    for (const entry of rawIntegrations) {
      const item = asRecord(entry);
      const key = typeof item.key === "string" ? item.key : typeof item.id === "string" ? item.id : "";
      if (!key) continue;
      const fallback = DEFAULT_INTEGRATIONS.find((candidate) => candidate.key === key);
      mergeIntegration(
        key,
        item.enabled === undefined ? (fallback?.enabled ?? false) : Boolean(item.enabled),
        typeof item.name === "string" ? item.name : undefined,
        typeof item.description === "string" ? item.description : undefined
      );
    }
  } else if (rawIntegrations && typeof rawIntegrations === "object") {
    for (const [key, value] of Object.entries(asRecord(rawIntegrations))) {
      const fallback = DEFAULT_INTEGRATIONS.find((item) => item.key === key);
      if (typeof value === "boolean") {
        mergeIntegration(key, value);
      } else {
        const item = asRecord(value);
        mergeIntegration(
          key,
          item.enabled === undefined ? (fallback?.enabled ?? false) : Boolean(item.enabled),
          typeof item.name === "string" ? item.name : undefined,
          typeof item.description === "string" ? item.description : undefined
        );
      }
    }
  }
  for (const fallback of DEFAULT_INTEGRATIONS) {
    if (!integrations.some((item) => item.key === fallback.key)) {
      integrations.push({ ...fallback });
    }
  }

  return { webhooks, integrations };
}

function serializeDraft(draft: IntegrationsDraft): string {
  return JSON.stringify(
    {
      webhooks: draft.webhooks.map((webhook) => ({
        id: webhook.id,
        url: webhook.url.trim(),
        events: webhook.eventsText
          .split(",")
          .map((event) => event.trim())
          .filter(Boolean),
        active: webhook.active,
      })),
      integrations: draft.integrations.map((integration) => ({
        key: integration.key,
        name: integration.name,
        description: integration.description,
        enabled: integration.enabled,
      })),
    },
    null,
    2
  );
}

export default function AdminIntegracoesPage() {
  const settings = useAdminData(() => listAdminSettings(), []);
  const setting: AdminSetting | null = React.useMemo(
    () => settings.data?.find((item) => item.key === SETTING_KEY) ?? null,
    [settings.data]
  );

  if (settings.loading && !settings.data) {
    return <PageSkeleton cards={2} />;
  }

  if (settings.error && !settings.data) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <AdminPageHeader
          title="Webhooks e integrações globais"
          subtitle="Integrações de plataforma e webhooks globais persistidos em configurações."
        />
        <ErrorState message={settings.error} onRetry={settings.reload} />
      </div>
    );
  }

  return (
    <IntegrationsEditor
      setting={setting}
      settingsLoaded={settings.data !== null}
      settingsError={settings.error}
      onReload={settings.reload}
    />
  );
}

function IntegrationsEditor({
  setting,
  settingsLoaded,
  settingsError,
  onReload,
}: {
  setting: AdminSetting | null;
  settingsLoaded: boolean;
  settingsError: string | null;
  onReload: () => void;
}) {
  const [initialDraft] = React.useState<IntegrationsDraft>(() =>
    parseDraft(setting?.valueJson)
  );
  const [webhooks, setWebhooks] = React.useState<WebhookDraft[]>(initialDraft.webhooks);
  const [integrations, setIntegrations] = React.useState<IntegrationDraft[]>(
    initialDraft.integrations
  );
  const [dirty, setDirty] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [validationErrors, setValidationErrors] = React.useState<string[]>([]);

  const markDirty = () => {
    setDirty(true);
    if (validationErrors.length > 0) setValidationErrors([]);
  };

  const addWebhook = () => {
    setWebhooks((current) => [
      ...current,
      {
        id: makeId(),
        url: "",
        eventsText: "application.created, candidate.stage_changed",
        active: true,
      },
    ]);
    markDirty();
  };

  const updateWebhook = (id: string, patch: Partial<WebhookDraft>) => {
    setWebhooks((current) =>
      current.map((webhook) => (webhook.id === id ? { ...webhook, ...patch } : webhook))
    );
    markDirty();
  };

  const removeWebhook = (id: string) => {
    setWebhooks((current) => current.filter((webhook) => webhook.id !== id));
    markDirty();
  };

  const toggleIntegration = (key: string, enabled: boolean) => {
    setIntegrations((current) =>
      current.map((integration) =>
        integration.key === key ? { ...integration, enabled } : integration
      )
    );
    markDirty();
  };

  const discardChanges = () => {
    const draft = parseDraft(setting?.valueJson);
    setWebhooks(draft.webhooks);
    setIntegrations(draft.integrations);
    setDirty(false);
    setValidationErrors([]);
    toast.info("Alterações descartadas.");
  };

  const validate = (): string[] => {
    const errors: string[] = [];
    webhooks.forEach((webhook, index) => {
      const label = `Webhook ${index + 1}`;
      const url = webhook.url.trim();
      if (!url) {
        errors.push(`${label}: informe a URL de destino.`);
      } else if (!/^https?:\/\//i.test(url)) {
        errors.push(`${label}: a URL deve começar com http:// ou https://.`);
      }
      const events = webhook.eventsText
        .split(",")
        .map((event) => event.trim())
        .filter(Boolean);
      if (events.length === 0) {
        errors.push(`${label}: informe ao menos um evento.`);
      }
    });
    return errors;
  };

  const handleSave = async () => {
    const errors = validate();
    if (errors.length > 0) {
      setValidationErrors(errors);
      toast.error(errors[0]);
      return;
    }
    setSaving(true);
    setValidationErrors([]);
    try {
      const valueJson = serializeDraft({ webhooks, integrations });
      await updateAdminSetting(SETTING_KEY, {
        valueJson,
        description: setting?.description || SETTING_DESCRIPTION,
      });
      toast.success("Configurações globais salvas.");
      setDirty(false);
      onReload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        breadcrumb={{ href: "/admin/configuracoes", label: "Configurações" }}
        title="Webhooks e integrações globais"
        subtitle="Configure destinos de webhook e habilite integrações de plataforma."
        actions={
          <>
            <AdminButton
              variant="ghost"
              onClick={discardChanges}
              disabled={!dirty || saving}
            >
              Descartar alterações
            </AdminButton>
            <AdminButton
              variant="primary"
              onClick={() => void handleSave()}
              loading={saving}
              disabled={!dirty}
            >
              Salvar configurações
            </AdminButton>
          </>
        }
      />

      <InfoBanner tone="info">
        Não há endpoint dedicado de webhooks globais. Esta configuração é armazenada na
        configuração de plataforma{" "}
        <code className="rounded bg-black/30 px-1 py-0.5 font-mono text-[12px]">
          {SETTING_KEY}
        </code>{" "}
        (GET/PATCH <code className="font-mono text-[12px]">/admin/settings</code>) e cada
        alteração é registrada na auditoria.
      </InfoBanner>

      {settingsLoaded && !setting && (
        <InfoBanner tone="warning">
          A configuração <code className="font-mono text-[12px]">{SETTING_KEY}</code> ainda
          não existe na plataforma. Ao salvar, ela será enviada via PATCH
          <code className="font-mono text-[12px]"> /admin/settings/{SETTING_KEY}</code>; caso
          o backend não faça upsert, crie a chave em Configurações antes.
        </InfoBanner>
      )}

      {setting?.updatedAt && (
        <p className="font-body text-body-sm text-dark-on-surface-variant">
          Última atualização: {formatDateTime(setting.updatedAt)}
          {setting.updatedBy ? ` · por ${setting.updatedBy}` : ""}
        </p>
      )}

      {settingsError && (
        <InfoBanner tone="warning">
          Não foi possível atualizar as configurações: {settingsError}
        </InfoBanner>
      )}

      {validationErrors.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-gutter-md"
        >
          <p className="font-label text-label-md text-rose-200">
            Corrija os problemas antes de salvar:
          </p>
          <ul className="mt-1.5 list-inside list-disc font-body text-body-sm text-rose-100/90">
            {validationErrors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      <Panel
        title="Webhooks globais"
        description={`${webhooks.length} destino(s) configurado(s)`}
        actions={
          <AdminButton variant="secondary" onClick={addWebhook}>
            Adicionar webhook
          </AdminButton>
        }
      >
        {webhooks.length === 0 ? (
          <EmptyState
            className="border-0 bg-transparent py-6"
            title="Nenhum webhook global cadastrado"
            description="Adicione um destino para receber eventos da plataforma em tempo real."
            action={
              <AdminButton variant="primary" onClick={addWebhook}>
                Adicionar webhook
              </AdminButton>
            }
          />
        ) : (
          <ul className="flex flex-col gap-gutter-md">
            {webhooks.map((webhook, index) => (
              <li
                key={webhook.id}
                className="rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3.5"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="font-label text-label-md text-dark-on-surface">
                      Webhook {index + 1}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <ToggleSwitch
                        checked={webhook.active}
                        onChange={(checked) => updateWebhook(webhook.id, { active: checked })}
                        label={`Webhook ${index + 1} ativo`}
                      />
                      <span className="font-body text-body-sm text-dark-on-surface-variant">
                        {webhook.active ? "Ativo" : "Inativo"}
                      </span>
                    </span>
                  </div>
                  <AdminButton
                    variant="danger"
                    onClick={() => removeWebhook(webhook.id)}
                    aria-label={`Remover webhook ${index + 1}`}
                  >
                    Remover
                  </AdminButton>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="URL de destino" htmlFor={`webhook-url-${webhook.id}`}>
                    <input
                      id={`webhook-url-${webhook.id}`}
                      type="url"
                      value={webhook.url}
                      onChange={(event) =>
                        updateWebhook(webhook.id, { url: event.target.value })
                      }
                      placeholder="https://api.exemplo.com/webhooks/hirebridge"
                      className={adminInputClasses}
                    />
                  </Field>
                  <Field
                    label="Eventos (separados por vírgula)"
                    htmlFor={`webhook-events-${webhook.id}`}
                    hint="Ex.: application.created, offer.accepted"
                  >
                    <input
                      id={`webhook-events-${webhook.id}`}
                      type="text"
                      list="global-webhook-events"
                      value={webhook.eventsText}
                      onChange={(event) =>
                        updateWebhook(webhook.id, { eventsText: event.target.value })
                      }
                      placeholder="application.created, candidate.stage_changed"
                      className={adminInputClasses}
                    />
                  </Field>
                </div>
              </li>
            ))}
          </ul>
        )}
        <datalist id="global-webhook-events">
          {EVENT_SUGGESTIONS.map((event) => (
            <option key={event} value={event} />
          ))}
        </datalist>
      </Panel>

      <Panel title="Integrações" description="Provedores externos habilitados na plataforma">
        <ul className="flex flex-col divide-y divide-dark-outline-variant">
          {integrations.map((integration) => (
            <li
              key={integration.key}
              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="font-label text-label-md text-dark-on-surface">
                  {integration.name}{" "}
                  <span className="font-mono text-body-sm font-normal text-dark-on-surface-variant">
                    ({integration.key})
                  </span>
                </p>
                {integration.description && (
                  <p className="mt-0.5 font-body text-body-sm text-dark-on-surface-variant">
                    {integration.description}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                <span
                  className={
                    integration.enabled
                      ? "font-label text-label-md text-emerald-300"
                      : "font-label text-label-md text-dark-on-surface-variant"
                  }
                >
                  {integration.enabled ? "Ativa" : "Inativa"}
                </span>
                <ToggleSwitch
                  checked={integration.enabled}
                  onChange={(checked) => toggleIntegration(integration.key, checked)}
                  label={`Ativar integração ${integration.name}`}
                />
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      {dirty && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-gutter-md py-3">
          <p className="font-body text-body-md text-amber-100">
            Existem alterações não salvas nesta configuração.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <AdminButton variant="ghost" onClick={discardChanges} disabled={saving}>
              Descartar
            </AdminButton>
            <AdminButton
              variant="primary"
              onClick={() => void handleSave()}
              loading={saving}
            >
              Salvar configurações
            </AdminButton>
          </div>
        </div>
      )}
    </div>
  );
}
