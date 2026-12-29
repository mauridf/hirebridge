"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Copy, ExternalLink, Eye } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/components/providers/auth-provider";
import { ApiException } from "@/lib/api";
import {
  getProfile,
  getPublicProfileSettings,
  updatePublicProfileSettings,
  publishPublicProfile,
  type CandidateProfile,
  type PublicProfileSettings,
} from "@/lib/candidate-api";

function errorDetail(err: unknown): string | null {
  return err instanceof ApiException ? err.error.detail ?? err.error.title : null;
}

export default function PerfilPublicoPage() {
  const { user } = useAuth();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [settings, setSettings] = React.useState<PublicProfileSettings | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [p, s] = await Promise.all([getProfile().catch(() => null), getPublicProfileSettings()]);
      setProfile(p);
      setSettings(s);
    } catch (err) {
      setSettings(null);
      setLoadError(errorDetail(err) ?? "Não foi possível carregar as configurações do perfil público.");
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
    if (!settings) return;
    setSaving(true);
    try {
      await updatePublicProfileSettings({
        slug: settings.slug,
        headline: settings.headline ?? "",
        about: settings.about ?? "",
        showSummary: settings.showSummary,
        showExperience: settings.showExperience,
        showSkills: settings.showSkills,
        showContact: settings.showContact,
      });
      await publishPublicProfile(settings.isPublished);
      const refreshed = await getPublicProfileSettings();
      setSettings(refreshed);
      toast.success("Configurações do perfil público salvas.");
    } catch (err) {
      toast.error(errorDetail(err) ?? "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function copyLink() {
    if (!settings) return;
    const url = `${window.location.origin}/p/${settings.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado.");
    } catch {
      toast.error("Não foi possível copiar o link.");
    }
  }

  if (loading && !settings) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  if (loadError || !settings) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex items-center gap-3">
          <Link
            href="/app/perfil"
            className="inline-flex h-9 w-9 items-center justify-center rounded border border-light-outline text-light-on-surface hover:bg-light-surface-container"
            aria-label="Voltar"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h2 className="font-headline text-headline-sm text-navy-900">Editor do perfil público</h2>
        </div>
        <div className="flex flex-col gap-3 rounded-md border border-danger bg-light-surface p-gutter-lg">
          <p className="font-body text-body-md text-light-on-surface">
            {loadError ?? "Não foi possível carregar as configurações do perfil público."}
          </p>
          <div>
            <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
              Tentar novamente
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const fullName = user?.fullName ?? "Candidato";
  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  const previewHeadline = settings.headline?.trim() || profile?.headline || "Título profissional";
  const previewAbout = settings.about?.trim() || profile?.summary || "";
  const publicHref = `/p/${settings.slug}`;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center gap-3">
        <Link
          href="/app/perfil"
          className="inline-flex h-9 w-9 items-center justify-center rounded border border-light-outline text-light-on-surface hover:bg-light-surface-container"
          aria-label="Voltar"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h2 className="font-headline text-headline-sm text-navy-900">Editor do perfil público</h2>
      </div>

      <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSave();
          }}
          className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
            <div>
              <h3 className="font-headline text-headline-sm text-navy-900">Configurações de exibição</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Por padrão (LGPD), seu perfil público só fica acessível se você ativar abaixo.
              </p>
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                settings.isPublished
                  ? "bg-success-bg text-light-on-surface"
                  : "bg-light-surface-container text-light-on-surface-variant"
              }`}
            >
              {settings.isPublished ? "Publicado" : "Privado"}
            </span>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-4">
            <Checkbox
              checked={settings.isPublished}
              onCheckedChange={(v) => setSettings({ ...settings, isPublished: v === true })}
            />
            <div>
              <p className="font-label text-label-lg text-navy-900">Ativar página pública do currículo</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Permite compartilhar seu link direto com recrutadores e em redes profissionais.
              </p>
            </div>
          </label>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="slug-publico">Link personalizado</Label>
            <div className="flex items-center gap-2">
              <span className="shrink-0 rounded border border-light-outline bg-light-surface-container-low px-3 py-2.5 font-mono text-mono-md text-light-on-surface-variant">
                /p/
              </span>
              <Input
                id="slug-publico"
                value={settings.slug}
                onChange={(e) =>
                  setSettings({ ...settings, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })
                }
                className="font-mono text-mono-md"
              />
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Use apenas letras minúsculas, números e hífens (3 a 60 caracteres).
            </p>
          </div>

          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="public-headline">Título de destaque da página</Label>
              <Input
                id="public-headline"
                value={settings.headline ?? ""}
                onChange={(e) => setSettings({ ...settings, headline: e.target.value })}
                placeholder={profile?.headline ?? "Ex.: Desenvolvedora Backend .NET Pleno"}
              />
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Se vazio, usamos o título profissional do seu perfil.
              </p>
            </div>
            <div className="flex flex-col gap-1.5 md:row-span-2">
              <Label htmlFor="public-about">Sobre mim (página pública)</Label>
              <Textarea
                id="public-about"
                rows={5}
                value={settings.about ?? ""}
                onChange={(e) => setSettings({ ...settings, about: e.target.value })}
                placeholder={profile?.summary ? "Resumo exibido na página pública..." : "Conte em poucas linhas sua trajetória e objetivos."}
              />
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Exibido apenas se &ldquo;Resumo profissional&rdquo; estiver marcado.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <span className="font-label text-label-md text-light-on-surface">Blocos visíveis na página pública</span>
            {[
              { key: "showSummary" as const, label: "Resumo profissional, título e links (GitHub / LinkedIn)" },
              { key: "showExperience" as const, label: "Experiências profissionais e formação" },
              { key: "showSkills" as const, label: "Competências técnicas e idiomas" },
              { key: "showContact" as const, label: "Exibir telefone e e-mail pessoal (recomendado manter oculto)" },
            ].map((b) => (
              <label key={b.key} className="flex cursor-pointer items-center gap-2.5">
                <Checkbox
                  checked={settings[b.key]}
                  onCheckedChange={(v) => setSettings({ ...settings, [b.key]: v === true })}
                />
                <span className="font-body text-body-md text-light-on-surface">{b.label}</span>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="inline-flex items-center gap-1.5 font-body text-body-sm tabular-nums text-light-on-surface-variant">
              <Eye className="h-4 w-4" /> {settings.viewsCount} visualização{settings.viewsCount === 1 ? "" : "ões"}
            </span>
            <div className="flex items-center gap-3">
              <Button type="button" variant="outline" onClick={() => void copyLink()}>
                <Copy className="h-4 w-4" /> Copiar link
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Salvando..." : "Salvar alterações"}
              </Button>
            </div>
          </div>
        </form>

        <aside className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-title text-title-md text-navy-900">Pré-visualização pública</h3>
            {settings.isPublished ? (
              <Link
                href={publicHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-label text-label-md text-bridge-700 hover:underline"
              >
                Abrir página <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span
                aria-disabled="true"
                title="Publique a página para abri-la"
                className="inline-flex cursor-not-allowed items-center gap-1 font-label text-label-md text-light-on-surface-variant opacity-60"
              >
                Abrir página <ExternalLink className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
          {!settings.isPublished && (
            <p className="font-body text-body-sm text-light-on-surface-variant">
              A página está privada. Marque &ldquo;Ativar página pública do currículo&rdquo; e salve para publicá-la em{" "}
              <span className="font-mono">{publicHref}</span>.
            </p>
          )}
          <div className="flex flex-col gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-light-primary-container font-headline text-headline-sm text-light-on-primary-container">
                {initials}
              </div>
              <div>
                <p className="font-headline text-headline-sm text-navy-900">{fullName}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {previewHeadline}
                  {settings.showSummary && profile?.city && profile?.state ? ` · ${profile.city}, ${profile.state}` : ""}
                </p>
              </div>
            </div>

            {settings.showSummary && (
              <div className="flex flex-col gap-1.5">
                {previewAbout ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant">{previewAbout}</p>
                ) : (
                  <p className="font-body text-body-sm italic text-light-on-surface-variant">
                    Adicione um texto em &ldquo;Sobre mim&rdquo; para aparecer aqui.
                  </p>
                )}
                {(profile?.githubUrl || profile?.linkedinUrl) && (
                  <p className="font-body text-body-sm text-bridge-700">
                    {[profile?.linkedinUrl, profile?.githubUrl].filter(Boolean).join(" · ")}
                  </p>
                )}
              </div>
            )}

            {settings.showExperience && (
              <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-2">
                <span className="font-label text-label-sm text-light-on-surface-variant">Experiências e formação</span>
                {profile && profile.experiences.length > 0 ? (
                  <ul className="flex flex-col gap-1">
                    {profile.experiences.slice(0, 2).map((exp) => (
                      <li key={exp.id} className="font-body text-body-sm text-light-on-surface">
                        {exp.title} · {exp.companyName}
                      </li>
                    ))}
                    {profile.experiences.length > 2 && (
                      <li className="font-body text-body-sm text-light-on-surface-variant">
                        +{profile.experiences.length - 2} outra{profile.experiences.length - 2 === 1 ? "" : "s"} experiência
                        {profile.experiences.length - 2 === 1 ? "" : "s"}
                      </li>
                    )}
                    {profile.education.slice(0, 1).map((edu) => (
                      <li key={edu.id} className="font-body text-body-sm text-light-on-surface-variant">
                        {edu.degree} · {edu.institution}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Suas experiências e formação do perfil aparecerão aqui.
                  </p>
                )}
              </div>
            )}

            {settings.showSkills && (
              <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-2">
                <span className="font-label text-label-sm text-light-on-surface-variant">Competências e idiomas</span>
                {profile && profile.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {profile.skills.slice(0, 6).map((s) => (
                      <span
                        key={s.skillId}
                        className="rounded-full bg-light-primary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-primary-container"
                      >
                        {s.name}
                      </span>
                    ))}
                    {profile.skills.length > 6 && (
                      <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">
                        +{profile.skills.length - 6}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Suas competências aparecerão aqui.
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-light-outline-variant pt-2 font-body text-body-sm text-light-on-surface-variant">
              <span>{settings.showContact ? "Contato visível na página" : "Contato direto oculto (LGPD)"}</span>
              <span className="font-label text-label-sm text-bridge-700">
                {settings.isPublished ? "Publicado" : "Privado"}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
