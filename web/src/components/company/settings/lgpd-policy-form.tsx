"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  getLgpdPolicy,
  updateLgpdPolicy,
  DEFAULT_LGPD_POLICY,
  type LgpdPolicyData,
} from "@/lib/company-api";

interface LgpdPolicyFormProps {
  companyId: string;
}

const RETENTION_OPTIONS = [
  { value: 6, label: "6 meses" },
  { value: 12, label: "12 meses (1 ano)" },
  { value: 24, label: "24 meses (2 anos)" },
  { value: 36, label: "36 meses (3 anos)" },
  { value: 48, label: "48 meses (4 anos)" },
  { value: 60, label: "60 meses (5 anos)" },
];

export function LgpdPolicyForm({ companyId }: LgpdPolicyFormProps) {
  const [policy, setPolicy] = React.useState<LgpdPolicyData>(DEFAULT_LGPD_POLICY);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await getLgpdPolicy(companyId);
      setPolicy(data);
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
        const data = await getLgpdPolicy(companyId);
        if (active) {
          setPolicy(data);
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

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await updateLgpdPolicy(companyId, policy);
      setSaved(true);
      toast.success("Políticas de LGPD salvas.");
    } catch {
      toast.error("Não foi possível salvar as políticas de LGPD.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Carregando políticas de LGPD...
        </p>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="flex flex-col items-start gap-2 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <h2 className="font-headline text-headline-sm text-navy-900">
          Políticas de LGPD e retenção de dados
        </h2>
        <p role="alert" className="font-body text-body-sm text-danger">
          Não foi possível carregar as políticas de LGPD.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
          Tentar novamente
        </Button>
      </section>
    );
  }

  const retentionOptions = RETENTION_OPTIONS.some((o) => o.value === policy.retentionMonths)
    ? RETENTION_OPTIONS
    : [
        ...RETENTION_OPTIONS,
        { value: policy.retentionMonths, label: `${policy.retentionMonths} meses` },
      ].sort((a, b) => a.value - b.value);

  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-3">
        <div>
          <h2 className="font-headline text-headline-sm text-navy-900">
            Políticas de LGPD e retenção de dados
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Defina por quanto tempo os dados dos candidatos são retidos e como tratar reprovados e consentimento.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="retencao-lgpd">Prazo de retenção de dados de candidatos</Label>
          <select
            id="retencao-lgpd"
            value={policy.retentionMonths}
            onChange={(e) => {
              setSaved(false);
              setPolicy({ ...policy, retentionMonths: Number(e.target.value) });
            }}
            disabled={saving}
            className="w-full rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
          >
            {retentionOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Após esse período, os dados são anonimizados ou excluídos.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 md:col-span-2">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={policy.anonymizeRejected}
              onChange={(e) => {
                setSaved(false);
                setPolicy({ ...policy, anonymizeRejected: e.target.checked });
              }}
              disabled={saving}
              className="mt-0.5 rounded border-light-outline text-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
            />
            <span className="font-body text-body-md text-light-on-surface">
              Anonimizar automaticamente dados pessoais de candidatos reprovados
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={policy.consentRequired}
              onChange={(e) => {
                setSaved(false);
                setPolicy({ ...policy, consentRequired: e.target.checked });
              }}
              disabled={saving}
              className="mt-0.5 rounded border-light-outline text-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
            />
            <span className="font-body text-body-md text-light-on-surface">
              Exigir consentimento explícito do candidato no envio da candidatura
            </span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 md:col-span-2">
          {saved && (
            <span role="status" className="font-body text-body-sm text-success">
              Políticas salvas.
            </span>
          )}
          <Button type="submit" disabled={saving}>
            {saving ? "Salvando..." : "Salvar políticas"}
          </Button>
        </div>
      </form>
    </section>
  );
}
