"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, FileEdit } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { getProfile, createResume, type CandidateProfile } from "@/lib/candidate-api";

const TEMPLATES = [
  { id: "classic", name: "Clássico ATS", description: "Coluna única, máxima legibilidade em qualquer leitor automático." },
  { id: "tech", name: "Moderno Tech", description: "Destaca stack técnica e links de GitHub/portfólio no topo." },
  { id: "executive", name: "Executivo Enxuto", description: "Visual sóbrio focado em resultados e cargos de liderança." },
];

function buildContentFromProfile(profile: CandidateProfile, fullName: string) {
  return JSON.stringify({
    header: {
      fullName,
      headline: profile.headline ?? "",
      city: profile.city ?? "",
      state: profile.state ?? "",
      linkedinUrl: profile.linkedinUrl ?? "",
      githubUrl: profile.githubUrl ?? "",
    },
    summary: profile.summary ?? "",
    experiences: profile.experiences,
    education: profile.education,
    skills: profile.skills,
    languages: profile.languages,
    certifications: profile.certifications,
    projects: profile.projects,
  });
}

export default function NovoCurriculoPage() {
  const router = useRouter();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [name, setName] = React.useState("Currículo Backend .NET — Foco Fintechs");
  const [template, setTemplate] = React.useState("classic");
  const [origin, setOrigin] = React.useState("profile");

  React.useEffect(() => {
    (async () => {
      try {
        const p = await getProfile();
        setProfile(p);
      } catch {
        // perfil ainda não existe
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { toast.error("Informe um título para o currículo."); return; }
    setSaving(true);
    try {
      const contentJson = profile
        ? buildContentFromProfile(profile, "Seu Nome")
        : JSON.stringify({});
      const id = await createResume({ name, template, contentJson });
      toast.success("Currículo criado.");
      router.push(`/app/curriculos/${id}/editor`);
    } catch {
      toast.error("Não foi possível criar o currículo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center gap-3">
        <Link href="/app/curriculos" className="inline-flex h-9 w-9 items-center justify-center rounded border border-light-outline text-light-on-surface hover:bg-light-surface-container" aria-label="Voltar">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h2 className="font-headline text-headline-sm text-navy-900">Criar novo currículo</h2>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div>
            <h3 className="font-headline text-headline-sm text-navy-900">1. Nome e ponto de partida</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">Dê um nome fácil de identificar e escolha se deseja preencher com os dados do seu perfil.</p>
          </div>
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cv-titulo">Título do currículo *</Label>
              <Input id="cv-titulo" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cv-origem">Importar conteúdo de</Label>
              <select id="cv-origem" value={origin} onChange={(e) => setOrigin(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none">
                <option value="profile">Meu Perfil HireBridge ({profile?.completeness ?? 0}% completo)</option>
                <option value="blank">Começar em branco</option>
              </select>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div>
            <h3 className="font-headline text-headline-sm text-navy-900">2. Escolha um template compatível com ATS</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">Todos os modelos geram PDF com texto selecionável e leitura perfeita por sistemas de triagem.</p>
          </div>
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-3">
            {TEMPLATES.map((t) => (
              <label
                key={t.id}
                className={`flex cursor-pointer flex-col gap-3 rounded-md p-4 ${
                  template === t.id
                    ? "border-2 border-bridge-500 bg-light-primary-container/30"
                    : "border border-light-outline-variant bg-light-surface hover:border-bridge-500"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md text-navy-900">{t.name}</span>
                  <input type="radio" name="template" checked={template === t.id} onChange={() => setTemplate(t.id)} className="text-bridge-700" />
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">{t.description}</p>
              </label>
            ))}
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <Link href="/app/curriculos" className="rounded border border-light-outline bg-light-surface px-4 py-2.5 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container">
            Cancelar
          </Link>
          <Button type="submit" disabled={saving || loading}>
            <FileEdit className="h-4 w-4" /> {saving ? "Criando..." : "Criar e abrir no editor"}
          </Button>
        </div>
      </form>
    </div>
  );
}