"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Eye, EyeOff, FileCheck2, Globe, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { ProfileHeader } from "@/components/candidate/profile-header";
import { Button } from "@/components/ui/button";
import { ApiException } from "@/lib/api";
import {
  getProfile,
  setVisibility,
  type CandidateProfile,
} from "@/lib/candidate-api";

/**
 * Valores aceitos pelo backend (`Enum.TryParse<CandidateVisibility>`):
 * Private, AppliedOnly, Public. O perfil retorna `visibility` em minúsculas
 * ("private" | "appliedonly" | "public").
 */
type VisibilityValue = "private" | "appliedonly" | "public";

const VISIBILITY_OPTIONS: {
  value: VisibilityValue;
  label: string;
  badge: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    value: "private",
    label: "Privado",
    badge: "Máxima privacidade",
    description:
      "Seu perfil fica visível apenas para você. Empresas não encontram você em buscas nem no banco de talentos; mesmo ao se candidatar, apenas a empresa da vaga tem acesso aos dados enviados na candidatura.",
    icon: EyeOff,
  },
  {
    value: "appliedonly",
    label: "Somente para empresas onde me candidatei",
    badge: "Equilíbrio",
    description:
      "Seu perfil fica oculto de buscas e do banco de talentos, mas visível para as empresas das vagas em que você se candidatou, para que possam avaliar seu histórico com mais contexto.",
    icon: FileCheck2,
  },
  {
    value: "public",
    label: "Público para recrutadores",
    badge: "Maior visibilidade",
    description:
      "Seu perfil aparece para empresas verificadas e recrutadores que buscam candidatos por cargo e competências. A página pública só fica acessível se você publicá-la no editor de perfil público.",
    icon: Globe,
  },
];

function normalizeVisibility(value?: string): VisibilityValue {
  const v = (value ?? "").toLowerCase().replace(/[^a-z]/g, "");
  if (v === "public") return "public";
  if (v === "appliedonly") return "appliedonly";
  return "private";
}

export default function PerfilPrivacidadePage() {
  const { user } = useAuth();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [selected, setSelected] = React.useState<VisibilityValue>("private");
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const p = await getProfile();
      setProfile(p);
      setSelected(normalizeVisibility(p.visibility));
    } catch {
      setLoadError("Não foi possível carregar seu perfil.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function handleSave() {
    if (!profile) return;
    setSaving(true);
    try {
      await setVisibility(selected);
      const p = await getProfile();
      setProfile(p);
      setSelected(normalizeVisibility(p.visibility));
      toast.success("Visibilidade do perfil atualizada.");
    } catch (err) {
      const detail = err instanceof ApiException ? err.error.detail ?? err.error.title : null;
      toast.error(detail ?? "Não foi possível atualizar a visibilidade.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !profile) {
    if (loadError) {
      return (
        <div className="flex flex-col gap-3 rounded-md border border-danger bg-light-surface p-gutter-lg">
          <p className="font-body text-body-md text-light-on-surface">{loadError}</p>
          <div>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
              Tentar novamente
            </Button>
          </div>
        </div>
      );
    }
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  const current = normalizeVisibility(profile.visibility);
  const changed = selected !== current;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <ProfileHeader profile={profile} fullName={user?.fullName ?? "Candidato"} />

      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant pb-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-light-primary-container text-light-on-primary-container">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-headline text-headline-sm text-navy-900">Visibilidade do perfil</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Escolha quem pode visualizar seu perfil nas buscas de recrutadores. Você pode mudar essa
                configuração a qualquer momento.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container px-3 py-1 font-label text-label-sm text-light-on-surface-variant">
            <Eye className="h-3.5 w-3.5" /> Atual:{" "}
            {VISIBILITY_OPTIONS.find((o) => o.value === current)?.label ?? current}
          </span>
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="sr-only">Selecione a visibilidade do seu perfil</legend>
          {VISIBILITY_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const checked = selected === opt.value;
            return (
              <label
                key={opt.value}
                className={`flex cursor-pointer items-start gap-3 rounded-md border p-4 transition-colors ${
                  checked
                    ? "border-bridge-500 bg-light-primary-container/30"
                    : "border-light-outline-variant bg-light-surface hover:border-bridge-500"
                }`}
              >
                <input
                  type="radio"
                  name="visibilidade-perfil"
                  value={opt.value}
                  checked={checked}
                  onChange={() => setSelected(opt.value)}
                  className="mt-1 accent-bridge-700"
                />
                <div className="flex flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Icon className="h-4 w-4 text-bridge-700" />
                    <span className="font-title text-title-md text-navy-900">{opt.label}</span>
                    <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">
                      {opt.badge}
                    </span>
                    {opt.value === current && (
                      <span className="rounded-full bg-success-bg px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">
                        Selecionado atualmente
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">{opt.description}</p>
                </div>
              </label>
            );
          })}
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant pt-4">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            A mudança vale imediatamente após salvar. Seu perfil público depende de publicação separada.
          </p>
          <Button type="button" onClick={handleSave} disabled={saving || !changed}>
            {saving ? "Salvando..." : "Salvar visibilidade"}
          </Button>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
        <article className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <h3 className="font-headline text-headline-sm text-navy-900">Página pública do currículo</h3>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Controle o link personalizado <code className="font-mono text-mono-md">/p/seu-nome</code>, o título,
            o resumo e quais blocos aparecem para quem acessa. Por padrão (LGPD), a página só fica acessível se
            você publicá-la.
          </p>
          <div className="mt-1">
            <Link href="/app/perfil-publico" className="font-label text-label-md text-bridge-700 hover:underline">
              Abrir editor do perfil público
            </Link>
          </div>
        </article>

        <article className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <h3 className="font-headline text-headline-sm text-navy-900">Privacidade e dados (LGPD)</h3>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Gerencie consentimentos, solicite a exportação dos seus dados ou a exclusão da conta conforme a Lei
            13.709/2018.
          </p>
          <div className="mt-1">
            <Link href="/app/privacidade" className="font-label text-label-md text-bridge-700 hover:underline">
              Ver privacidade e dados
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
}
