"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface LgpdPolicyFormProps {
  companyId: string;
}

/**
 * TODO: substituir por persistência real quando o backend expor
 * os campos dpoEmail, retentionMonths e consentText no CompanyDetail.
 * Por ora, os dados ficam em localStorage (estado local).
 */
const STORAGE_KEY = (companyId: string) => `hb_lgpd_policy_${companyId}`;

interface LgpdPolicy {
  retentionMonths: string;
  dpoEmail: string;
  consentText: string;
  autoAnonymize: boolean;
  requireExplicitConsent: boolean;
}

const DEFAULTS: LgpdPolicy = {
  retentionMonths: "12 meses após última interação",
  dpoEmail: "",
  consentText:
    "Ao enviar sua candidatura, você autoriza a empresa a tratar seus dados exclusivamente para processos seletivos, podendo solicitar exclusão a qualquer momento.",
  autoAnonymize: true,
  requireExplicitConsent: true,
};

export function LgpdPolicyForm({ companyId }: LgpdPolicyFormProps) {
  const [policy, setPolicy] = React.useState<LgpdPolicy>(DEFAULTS);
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
          setPolicy({ ...DEFAULTS, ...parsed });
        }
      } catch {
        // ignore
      }
      setLoaded(true);
    });

    return () => { active = false; };
  }, [companyId]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      localStorage.setItem(STORAGE_KEY(companyId), JSON.stringify(policy));
      // TODO: PATCH /api/v1/companies/{id}/lgpd-policy quando o backend expor
      toast.success("Políticas de LGPD salvas (estado local).");
    } catch {
      toast.error("Não foi possível salvar as políticas.");
    } finally {
      setSaving(false);
    }
  }

  if (!loaded) return null;

  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-3">
        <div>
          <h2 className="font-headline text-headline-sm text-navy-900">
            Políticas de LGPD e retenção de dados
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Defina por quanto tempo os currículos permanecem no banco de talentos e quem responde pela privacidade.
          </p>
        </div>
        <span className="rounded bg-success-bg px-2.5 py-1 font-label text-label-sm text-light-on-surface">
          LGPD em conformidade
        </span>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="retencao-lgpd">Prazo de retenção de currículos</Label>
          <select
            id="retencao-lgpd"
            value={policy.retentionMonths}
            onChange={(e) => setPolicy({ ...policy, retentionMonths: e.target.value })}
            disabled={saving}
            className="w-full rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
          >
            <option>6 meses após encerramento da vaga</option>
            <option>12 meses após última interação</option>
            <option>24 meses com renovação de consentimento</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="dpo-email">E-mail do Encarregado (DPO)</Label>
          <Input
            id="dpo-email"
            type="email"
            placeholder="dpo@empresa.com.br"
            value={policy.dpoEmail}
            onChange={(e) => setPolicy({ ...policy, dpoEmail: e.target.value })}
            disabled={saving}
          />
        </div>

        <div className="flex flex-col gap-1.5 md:col-span-2">
          <Label htmlFor="termo-consentimento">
            Aviso de consentimento exibido na candidatura
          </Label>
          <Textarea
            id="termo-consentimento"
            rows={2}
            value={policy.consentText}
            onChange={(e) => setPolicy({ ...policy, consentText: e.target.value })}
            disabled={saving}
          />
        </div>

        <div className="flex flex-col gap-2.5 md:col-span-2">
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={policy.autoAnonymize}
              onChange={(e) => setPolicy({ ...policy, autoAnonymize: e.target.checked })}
              disabled={saving}
              className="rounded border-light-outline text-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
            />
            <span className="font-body text-body-md text-light-on-surface">
              Anonimizar automaticamente dados pessoais após o término do prazo de retenção
            </span>
          </label>
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={policy.requireExplicitConsent}
              onChange={(e) =>
                setPolicy({ ...policy, requireExplicitConsent: e.target.checked })
              }
              disabled={saving}
              className="rounded border-light-outline text-light-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
            />
            <span className="font-body text-body-md text-light-on-surface">
              Exigir aceite explícito do candidato antes da inclusão no Banco de Talentos
            </span>
          </label>
        </div>

        <div className="md:col-span-2 flex justify-end">
          <Button type="submit" disabled={saving}>
            {saving ? "Salvando..." : "Salvar políticas"}
          </Button>
        </div>
      </form>
    </section>
  );
}
