"use client";

import * as React from "react";
import { toast } from "sonner";
import { Download, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  listConsents,
  grantConsent,
  requestDataExport,
  requestAccountDeletion,
  type ConsentItem,
} from "@/lib/candidate-api";

const VISIBILITY_OPTIONS = [
  { type: "talent_pool", label: "Perfil visível para empresas verificadas", description: "Permite que recrutadores encontrem você no banco de talentos pelo título e skills." },
  { type: "hide_current_company", label: "Ocultar minha empresa atual", description: "Empresas vinculadas ao CNPJ informado não visualizam seu perfil." },
  { type: "analytics", label: "Análise de compatibilidade com IA explicável", description: "Usar seus dados de currículo para calcular score ATS e recomendações de vagas." },
];

export default function PrivacidadePage() {
  const [consents, setConsents] = React.useState<ConsentItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [exporting, setExporting] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  async function load() {
    try {
      const list = await listConsents();
      setConsents(list);
    } catch {
      setConsents([]);
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await listConsents();
        if (!cancelled) setConsents(list);
      } catch {
        if (!cancelled) setConsents([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function isGranted(type: string): boolean {
    const latest = consents.filter((c) => c.type === type).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
    return latest?.granted ?? false;
  }

  async function handleToggle(type: string, granted: boolean) {
    try {
      await grantConsent(type, granted);
      await load();
      toast.success("Preferência atualizada.");
    } catch {
      toast.error("Não foi possível atualizar.");
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      await requestDataExport();
      toast.success("Solicitação de exportação registrada. Você receberá um link em até 15 dias.");
    } catch {
      toast.error("Não foi possível solicitar a exportação.");
    } finally {
      setExporting(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Tem certeza que deseja excluir sua conta? Seus dados serão anonimizados em até 15 dias úteis.")) return;
    setDeleting(true);
    try {
      await requestAccountDeletion();
      toast.success("Solicitação de exclusão registrada. Você receberá uma confirmação por e-mail.");
    } catch {
      toast.error("Não foi possível solicitar a exclusão.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <h2 className="font-headline text-headline-md text-navy-900">Privacidade e dados (LGPD)</h2>

      <section className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <h3 className="font-headline text-headline-sm text-navy-900">Visibilidade e consentimentos</h3>
        {loading ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>
        ) : (
          <div className="divide-y divide-light-outline-variant">
            {VISIBILITY_OPTIONS.map((opt) => (
              <label key={opt.type} className="flex cursor-pointer items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="font-title text-title-md text-light-on-surface">{opt.label}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{opt.description}</p>
                </div>
                <Checkbox checked={isGranted(opt.type)} onCheckedChange={(v) => handleToggle(opt.type, v === true)} />
              </label>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="flex max-w-xl flex-col gap-1">
          <h3 className="font-headline text-headline-sm text-navy-900">Exportar meus dados (Portabilidade LGPD)</h3>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Baixe uma cópia completa com perfil, currículos, candidaturas e registros de consentimento em JSON e PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          className="inline-flex shrink-0 items-center gap-2 rounded border border-light-outline px-4 py-2.5 font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-50"
        >
          <Download className="h-4 w-4" /> {exporting ? "Solicitando..." : "Solicitar pacote de dados"}
        </button>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-danger bg-light-surface p-gutter-lg">
        <div className="flex max-w-xl flex-col gap-1">
          <h3 className="font-headline text-headline-sm text-danger">Excluir conta e anonimizar dados</h3>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Encerra sua conta e remove seus dados pessoais em até 15 dias úteis, conforme a Lei 13.709/2018.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="inline-flex shrink-0 items-center gap-2 rounded bg-danger-bg px-4 py-2.5 font-label text-label-md text-navy-900 hover:opacity-90 disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" /> {deleting ? "Solicitando..." : "Solicitar exclusão"}
        </button>
      </section>
    </div>
  );
}