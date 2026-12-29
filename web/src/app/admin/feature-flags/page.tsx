"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  AdminButton,
  AdminPageHeader,
  Badge,
  EmptyState,
  ErrorState,
  Field,
  InfoBanner,
  PageSkeleton,
  ToggleSwitch,
  adminInputClasses,
  adminTextareaClasses,
} from "@/components/admin/admin-ui";
import { getErrorMessage, useAdminData } from "@/components/admin/hooks";
import {
  listAdminFeatureFlags,
  updateAdminFeatureFlag,
  type AdminFeatureFlag,
} from "@/lib/admin-api";

export default function AdminFeatureFlagsPage() {
  const { data: flags, loading, refreshing, error, reload } = useAdminData(
    () => listAdminFeatureFlags(),
    []
  );

  if (loading && !flags) {
    return <PageSkeleton cards={4} />;
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Feature flags"
        subtitle="Rollout progressivo por percentual de tráfego ou audiência específica em produção."
        actions={
          <AdminButton variant="ghost" onClick={reload} loading={refreshing}>
            Atualizar
          </AdminButton>
        }
      />

      <InfoBanner tone="info">
        O backend expõe listagem e atualização (PATCH) das flags existentes. Novas chaves são
        criadas por seed/migração; cada alteração é registrada na auditoria.
      </InfoBanner>

      {error && !flags ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <>
          {error && (
            <InfoBanner tone="warning">
              Não foi possível atualizar as feature flags: {error}
            </InfoBanner>
          )}

          {!flags || flags.length === 0 ? (
            <EmptyState
              title="Nenhuma feature flag cadastrada"
              description="As flags cadastradas no backend aparecerão aqui para edição de rollout e audiência."
            />
          ) : (
            <div
              className={
                refreshing
                  ? "grid gap-gutter-md opacity-60 transition-opacity xl:grid-cols-2"
                  : "grid gap-gutter-md xl:grid-cols-2"
              }
            >
              {flags.map((flag) => (
                <FlagCard
                  key={`${flag.key}:${flag.isEnabled}:${flag.rolloutPercent}:${flag.audienceJson}`}
                  flag={flag}
                  onSaved={reload}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function FlagCard({ flag, onSaved }: { flag: AdminFeatureFlag; onSaved: () => void }) {
  const [enabled, setEnabled] = React.useState(flag.isEnabled);
  const [rollout, setRollout] = React.useState(String(flag.rolloutPercent));
  const [audienceJson, setAudienceJson] = React.useState(flag.audienceJson || "{}");
  const [errors, setErrors] = React.useState<{ rollout?: string; audience?: string }>({});
  const [saving, setSaving] = React.useState(false);

  const dirty =
    enabled !== flag.isEnabled ||
    rollout !== String(flag.rolloutPercent) ||
    audienceJson !== (flag.audienceJson || "{}");

  const rolloutNumber = Number(rollout);
  const rolloutValid =
    rollout.trim() !== "" &&
    Number.isFinite(rolloutNumber) &&
    rolloutNumber >= 0 &&
    rolloutNumber <= 100;
  const sliderValue = rolloutValid ? Math.round(rolloutNumber) : 0;

  const discard = () => {
    setEnabled(flag.isEnabled);
    setRollout(String(flag.rolloutPercent));
    setAudienceJson(flag.audienceJson || "{}");
    setErrors({});
  };

  const handleSave = async () => {
    const nextErrors: { rollout?: string; audience?: string } = {};
    if (!rolloutValid) {
      nextErrors.rollout = "Informe um percentual entre 0 e 100.";
    }
    let parsedAudience: unknown = null;
    let audienceOk = false;
    try {
      parsedAudience = JSON.parse(audienceJson.trim() || "{}");
      audienceOk = parsedAudience !== null && typeof parsedAudience === "object";
    } catch {
      audienceOk = false;
    }
    if (!audienceOk) {
      nextErrors.audience =
        'JSON inválido. Use um objeto, ex.: {"companies": []} ou {}.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      await updateAdminFeatureFlag(flag.key, {
        isEnabled: enabled,
        rolloutPercent: Math.round(rolloutNumber),
        audienceJson: audienceJson.trim() || "{}",
      });
      toast.success(`Feature flag "${flag.key}" atualizada.`);
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-dark-outline-variant bg-dark-surface-container-low p-gutter-lg">
      <header className="flex items-start justify-between gap-3 border-b border-dark-outline-variant pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="break-all font-mono text-title-md text-dark-on-surface">{flag.key}</h2>
            <Badge tone={flag.isEnabled ? "success" : "neutral"}>
              {flag.isEnabled ? "Ativa" : "Inativa"}
            </Badge>
            <Badge tone="neutral">Rollout {flag.rolloutPercent}%</Badge>
          </div>
          {flag.description && (
            <p className="mt-1 font-body text-body-sm text-dark-on-surface-variant">
              {flag.description}
            </p>
          )}
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-dark-outline-variant bg-dark-surface-container p-3">
            <div>
              <p className="font-label text-label-md text-dark-on-surface">Flag habilitada</p>
              <p className="font-body text-body-sm text-dark-on-surface-variant">
                {enabled ? "Será avaliada pelo rollout/audiência" : "Desligada para todos"}
              </p>
            </div>
            <ToggleSwitch
              checked={enabled}
              onChange={setEnabled}
              label={`Habilitar feature flag ${flag.key}`}
            />
          </div>

          <Field
            label="Rollout (%)"
            htmlFor={`flag-rollout-${flag.key}`}
            error={errors.rollout}
            hint="Percentual de tráfego elegível (0 a 100)."
          >
            <div className="flex items-center gap-3">
              <input
                id={`flag-rollout-range-${flag.key}`}
                type="range"
                min={0}
                max={100}
                step={1}
                value={sliderValue}
                onChange={(event) => {
                  setRollout(event.target.value);
                  if (errors.rollout) setErrors((current) => ({ ...current, rollout: undefined }));
                }}
                className="h-1.5 flex-1 cursor-pointer accent-[#37BDBD]"
                aria-label={`Slider de rollout da flag ${flag.key}`}
              />
              <input
                id={`flag-rollout-${flag.key}`}
                type="number"
                min={0}
                max={100}
                step={1}
                value={rollout}
                onChange={(event) => {
                  setRollout(event.target.value);
                  if (errors.rollout) setErrors((current) => ({ ...current, rollout: undefined }));
                }}
                className={`${adminInputClasses} w-20 text-right tabular-nums`}
                aria-invalid={Boolean(errors.rollout) || undefined}
              />
            </div>
          </Field>
        </div>

        <Field
          label="Audiência (audienceJson)"
          htmlFor={`flag-audience-${flag.key}`}
          error={errors.audience}
          hint='Objeto JSON com critérios de audiência. {} = todos os elegíveis pelo rollout.'
        >
          <textarea
            id={`flag-audience-${flag.key}`}
            rows={5}
            value={audienceJson}
            onChange={(event) => {
              setAudienceJson(event.target.value);
              if (errors.audience) setErrors((current) => ({ ...current, audience: undefined }));
            }}
            className={`${adminTextareaClasses} font-mono text-body-sm`}
            spellCheck={false}
            placeholder="{}"
            aria-invalid={Boolean(errors.audience) || undefined}
          />
        </Field>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-dark-outline-variant pt-3">
        <span className="font-body text-body-sm text-dark-on-surface-variant">
          {dirty ? "Alterações não salvas" : "Sem alterações pendentes"}
        </span>
        <div className="flex items-center gap-2">
          <AdminButton variant="ghost" onClick={discard} disabled={!dirty || saving}>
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
      </footer>
    </article>
  );
}
