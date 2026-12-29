"use client";

import * as React from "react";
import Link from "next/link";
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
  adminInputClasses,
  adminTextareaClasses,
  buttonClasses,
} from "@/components/admin/admin-ui";
import { getErrorMessage, useAdminData } from "@/components/admin/hooks";
import {
  formatDateTime,
  listAdminSettings,
  updateAdminSetting,
  type AdminSetting,
} from "@/lib/admin-api";

const KEY_PATTERN = /^[a-z][a-z0-9_.-]{1,63}$/;

function validateJson(value: string): string | null {
  if (!value.trim()) return "Informe um valor JSON (ex.: true, \"texto\" ou {\"chave\": 1}).";
  try {
    JSON.parse(value);
    return null;
  } catch {
    return "JSON inválido. Use aspas para textos, ex.: \"valor\".";
  }
}

export default function AdminConfiguracoesPage() {
  const { data: settings, loading, refreshing, error, reload } = useAdminData(
    () => listAdminSettings(),
    []
  );

  const [newKey, setNewKey] = React.useState("");
  const [newValue, setNewValue] = React.useState("");
  const [newDescription, setNewDescription] = React.useState("");
  const [newErrors, setNewErrors] = React.useState<{ key?: string; value?: string }>({});
  const [creating, setCreating] = React.useState(false);

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: { key?: string; value?: string } = {};
    const key = newKey.trim().toLowerCase();
    if (!KEY_PATTERN.test(key)) {
      errors.key = "Use letras minúsculas, números, ponto, hífen ou underscore (2 a 64 caracteres, começando por letra).";
    }
    const valueError = validateJson(newValue);
    if (valueError) errors.value = valueError;
    setNewErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setCreating(true);
    try {
      await updateAdminSetting(key, {
        valueJson: newValue.trim(),
        description: newDescription.trim() || undefined,
      });
      toast.success(`Configuração "${key}" salva.`);
      setNewKey("");
      setNewValue("");
      setNewDescription("");
      setNewErrors({});
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  if (loading && !settings) {
    return <PageSkeleton cards={2} />;
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Configurações da plataforma"
        subtitle="Chaves de configuração persistidas em platform_settings, com valor JSON e descrição."
        actions={
          <>
            <AdminButton variant="ghost" onClick={reload} loading={refreshing}>
              Atualizar
            </AdminButton>
            <Link href="/admin/integracoes" className={buttonClasses("secondary")}>
              Webhooks globais
            </Link>
          </>
        }
      />

      <InfoBanner tone="info">
        Cada configuração é salva individualmente via PATCH{" "}
        <code className="font-mono text-[12px]">/admin/settings/&#123;key&#125;</code>. O valor
        deve ser um JSON válido: use aspas para textos (ex.:{" "}
        <code className="font-mono text-[12px]">&quot;suporte@hirebridge.com.br&quot;</code>),{" "}
        <code className="font-mono text-[12px]">true</code> para booleanos ou objetos/arrays.
      </InfoBanner>

      {error && !settings ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <>
          {error && (
            <InfoBanner tone="warning">
              Não foi possível atualizar as configurações: {error}
            </InfoBanner>
          )}

          {!settings || settings.length === 0 ? (
            <EmptyState
              title="Nenhuma configuração cadastrada"
              description="Adicione a primeira chave de configuração no formulário abaixo."
            />
          ) : (
            <div
              className={
                refreshing
                  ? "flex flex-col gap-gutter-md opacity-60 transition-opacity"
                  : "flex flex-col gap-gutter-md"
              }
            >
              {settings.map((setting) => (
                <SettingEditor key={setting.key} setting={setting} onSaved={reload} />
              ))}
            </div>
          )}
        </>
      )}

      <Panel
        title="Nova configuração"
        description="Cadastre ou sobrescreva uma chave de configuração da plataforma"
      >
        <form onSubmit={handleCreate} noValidate className="flex flex-col gap-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Field
              label="Chave (key)"
              htmlFor="new-setting-key"
              error={newErrors.key}
              hint="Ex.: support_email, signup_enabled, global_integrations"
            >
              <input
                id="new-setting-key"
                type="text"
                value={newKey}
                onChange={(event) => setNewKey(event.target.value)}
                placeholder="minha_configuracao"
                className={`${adminInputClasses} font-mono text-body-sm`}
                aria-invalid={Boolean(newErrors.key) || undefined}
              />
            </Field>
            <Field
              label="Descrição (opcional)"
              htmlFor="new-setting-description"
              hint="Ajuda outros administradores a entenderem a finalidade da chave."
            >
              <input
                id="new-setting-description"
                type="text"
                value={newDescription}
                onChange={(event) => setNewDescription(event.target.value)}
                placeholder="Descrição da configuração"
                className={adminInputClasses}
              />
            </Field>
            <Field
              label="Valor (valueJson)"
              htmlFor="new-setting-value"
              error={newErrors.value}
              hint='JSON válido. Ex.: true · "texto" · {"enabled": true}'
              className="lg:col-span-2"
            >
              <textarea
                id="new-setting-value"
                rows={4}
                value={newValue}
                onChange={(event) => setNewValue(event.target.value)}
                placeholder='{"chave": "valor"}'
                className={`${adminTextareaClasses} font-mono text-body-sm`}
                spellCheck={false}
                aria-invalid={Boolean(newErrors.value) || undefined}
              />
            </Field>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              A criação de uma nova chave depende do backend aceitar PATCH em chave inexistente
              (upsert).
            </p>
            <AdminButton variant="primary" type="submit" loading={creating}>
              Salvar configuração
            </AdminButton>
          </div>
        </form>
      </Panel>
    </div>
  );
}

function SettingEditor({
  setting,
  onSaved,
}: {
  setting: AdminSetting;
  onSaved: () => void;
}) {
  const [valueJson, setValueJson] = React.useState(setting.valueJson);
  const [description, setDescription] = React.useState(setting.description);
  const [valueError, setValueError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const dirty =
    valueJson !== setting.valueJson || description !== setting.description;

  const handleSave = async () => {
    const jsonError = validateJson(valueJson);
    if (jsonError) {
      setValueError(jsonError);
      return;
    }
    setValueError(null);
    setSaving(true);
    const trimmedValue = valueJson.trim();
    const trimmedDescription = description.trim();
    try {
      await updateAdminSetting(setting.key, {
        valueJson: trimmedValue,
        description: trimmedDescription || undefined,
      });
      setValueJson(trimmedValue);
      setDescription(trimmedDescription);
      toast.success(`Configuração "${setting.key}" salva.`);
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setValueJson(setting.valueJson);
    setDescription(setting.description);
    setValueError(null);
  };

  return (
    <section className="rounded-xl border border-dark-outline-variant bg-dark-surface-container-low">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-dark-outline-variant px-gutter-lg py-gutter-md">
        <div className="min-w-0">
          <h2 className="break-all font-mono text-title-md text-dark-on-surface">
            {setting.key}
          </h2>
          <p className="mt-0.5 font-body text-body-sm text-dark-on-surface-variant">
            {setting.updatedAt
              ? `Atualizada em ${formatDateTime(setting.updatedAt)}`
              : "Sem registro de atualização"}
            {setting.updatedBy ? ` · por ${setting.updatedBy}` : ""}
          </p>
        </div>
        {dirty && (
          <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 font-label text-label-sm text-amber-200">
            Alterações não salvas
          </span>
        )}
      </header>
      <div className="flex flex-col gap-4 p-gutter-lg">
        <div className="grid gap-4 lg:grid-cols-2">
          <Field
            label="Valor (valueJson)"
            htmlFor={`setting-value-${setting.key}`}
            error={valueError}
            hint='JSON válido. Ex.: true · "texto" · {"chave": 1}'
          >
            <textarea
              id={`setting-value-${setting.key}`}
              rows={4}
              value={valueJson}
              onChange={(event) => {
                setValueJson(event.target.value);
                if (valueError) setValueError(null);
              }}
              className={`${adminTextareaClasses} font-mono text-body-sm`}
              spellCheck={false}
              aria-invalid={Boolean(valueError) || undefined}
            />
          </Field>
          <Field
            label="Descrição"
            htmlFor={`setting-description-${setting.key}`}
            hint="Opcional. Explica a finalidade desta chave."
          >
            <input
              id={`setting-description-${setting.key}`}
              type="text"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Descrição da configuração"
              className={adminInputClasses}
            />
          </Field>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <AdminButton
            variant="ghost"
            onClick={handleDiscard}
            disabled={!dirty || saving}
          >
            Descartar
          </AdminButton>
          <AdminButton
            variant="primary"
            onClick={() => void handleSave()}
            loading={saving}
            disabled={!dirty}
          >
            Salvar
          </AdminButton>
        </div>
      </div>
    </section>
  );
}
