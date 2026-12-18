"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Copy, ExternalLink } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/components/providers/auth-provider";
import {
  getProfile,
  getPublicProfileSettings,
  updatePublicProfileSettings,
  publishPublicProfile,
  type CandidateProfile,
  type PublicProfileSettings,
} from "@/lib/candidate-api";

export default function PerfilPublicoPage() {
  const { user } = useAuth();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [settings, setSettings] = React.useState<PublicProfileSettings | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    (async () => {
      try {
        const [p, s] = await Promise.all([getProfile().catch(() => null), getPublicProfileSettings().catch(() => null)]);
        setProfile(p);
        setSettings(s ?? {
          slug: (user?.fullName ?? "candidato").toLowerCase().replace(/\s+/g, "-"),
          isPublished: false,
          showSummary: true,
          showExperience: true,
          showSkills: true,
          showContact: false,
          viewsCount: 0,
        });
      } finally {
        setLoading(false);
      }
    })();
  }, [user?.fullName]);

  async function handleSave() {
    if (!settings) return;
    setSaving(true);
    try {
      await updatePublicProfileSettings(settings);
      await publishPublicProfile(settings.isPublished);
      toast.success("Configurações do perfil público salvas.");
    } catch {
      toast.error("Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  function copyLink() {
    const url = `${window.location.origin}/p/${settings?.slug ?? ""}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copiado.");
  }

  if (loading || !settings) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  const fullName = user?.fullName ?? "Candidato";
  const initials = fullName.split(" ").slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center gap-3">
        <Link href="/app/perfil" className="inline-flex h-9 w-9 items-center justify-center rounded border border-light-outline text-light-on-surface hover:bg-light-surface-container" aria-label="Voltar">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h2 className="font-headline text-headline-sm text-navy-900">Editor do perfil público</h2>
      </div>

      <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
        <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-7">
          <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
            <div>
              <h3 className="font-headline text-headline-sm text-navy-900">Configurações de exibição</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">Por padrão (LGPD), seu perfil público só fica acessível se você ativar abaixo.</p>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${settings.isPublished ? "bg-success-bg text-light-on-surface" : "bg-light-surface-container text-light-on-surface-variant"}`}>
              {settings.isPublished ? "Publicado" : "Privado"}
            </span>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-4">
            <Checkbox checked={settings.isPublished} onCheckedChange={(v) => setSettings({ ...settings, isPublished: v === true })} />
            <div>
              <p className="font-label text-label-lg text-navy-900">Ativar página pública do currículo</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">Permite compartilhar seu link direto com recrutadores e em redes profissionais.</p>
            </div>
          </label>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="slug-publico">Link personalizado</Label>
            <div className="flex items-center gap-2">
              <span className="shrink-0 rounded border border-light-outline bg-light-surface-container-low px-3 py-2.5 font-mono text-mono-md text-light-on-surface-variant">
                hirebridge.com.br/p/
              </span>
              <Input id="slug-publico" value={settings.slug} onChange={(e) => setSettings({ ...settings, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} className="font-mono text-mono-md" />
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <span className="font-label text-label-md text-light-on-surface">Blocos visíveis na página pública</span>
            {[
              { key: "showSummary" as const, label: "Resumo profissional e links (GitHub / LinkedIn)" },
              { key: "showExperience" as const, label: "Experiências profissionais e formação" },
              { key: "showSkills" as const, label: "Competências técnicas e idiomas" },
              { key: "showContact" as const, label: "Exibir telefone e e-mail pessoal (recomendado manter oculto)" },
            ].map((b) => (
              <label key={b.key} className="flex cursor-pointer items-center gap-2.5">
                <Checkbox checked={settings[b.key]} onCheckedChange={(v) => setSettings({ ...settings, [b.key]: v === true })} />
                <span className="font-body text-body-md text-light-on-surface">{b.label}</span>
              </label>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={copyLink}>
              <Copy className="h-4 w-4" /> Copiar link
            </Button>
            <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar alterações"}</Button>
          </div>
        </form>

        <aside className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="font-title text-title-md text-navy-900">Pré-visualização pública</h3>
            {settings.isPublished && (
              <Link href={`/p/${settings.slug}`} target="_blank" className="inline-flex items-center gap-1 font-label text-label-md text-bridge-700 hover:underline">
                Abrir página <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
          <div className="flex flex-col gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-light-primary-container font-headline text-headline-sm text-light-on-primary-container">
                {initials}
              </div>
              <div>
                <p className="font-headline text-headline-sm text-navy-900">{fullName}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {profile?.headline ?? "Título profissional"}
                  {profile?.city && profile?.state ? ` · ${profile.city}, ${profile.state}` : ""}
                </p>
              </div>
            </div>
            {profile?.summary && <p className="font-body text-body-sm text-light-on-surface-variant">{profile.summary}</p>}
            {profile && profile.skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {profile.skills.slice(0, 3).map((s) => (
                  <span key={s.skillId} className="rounded-full bg-light-primary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-primary-container">
                    {s.name}
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between border-t border-light-outline-variant pt-2 font-body text-body-sm text-light-on-surface-variant">
              <span>{settings.showContact ? "Contato visível" : "Contato direto oculto (LGPD)"}</span>
              <span className="font-label text-label-sm text-bridge-700">{profile?.githubUrl ?? ""}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}