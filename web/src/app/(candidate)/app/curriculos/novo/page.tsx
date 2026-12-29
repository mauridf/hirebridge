"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, FileEdit } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ApiException } from "@/lib/api";
import {
  getProfile,
  getMe,
  listRecommendedJobs,
  createResume,
  type CandidateProfile,
  type RecommendedJobItem,
} from "@/lib/candidate-api";

const TEMPLATES = [
  { id: "classic", name: "Clássico ATS", description: "Coluna única, máxima legibilidade em qualquer leitor automático." },
  { id: "tech", name: "Moderno Tech", description: "Destaca stack técnica e links de GitHub/portfólio no topo." },
  { id: "executive", name: "Executivo Enxuto", description: "Visual sóbrio focado em resultados e cargos de liderança." },
];

function buildContentFromProfile(profile: CandidateProfile, header: { fullName: string; email?: string; phone?: string }) {
  return JSON.stringify({
    header: {
      fullName: header.fullName,
      headline: profile.headline ?? "",
      email: header.email ?? "",
      phone: header.phone ?? "",
      city: profile.city ?? "",
      state: profile.state ?? "",
      linkedinUrl: profile.linkedinUrl ?? "",
      githubUrl: profile.githubUrl ?? "",
      portfolioUrl: profile.portfolioUrl ?? "",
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

function buildBlankContent(fullName: string) {
  return JSON.stringify({
    header: { fullName },
    summary: "",
    experiences: [],
    education: [],
    skills: [],
    languages: [],
    certifications: [],
    projects: [],
  });
}

export default function NovoCurriculoPage() {
  const router = useRouter();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [profileError, setProfileError] = React.useState(false);
  const [fullName, setFullName] = React.useState("");
  const [accountEmail, setAccountEmail] = React.useState("");
  const [accountPhone, setAccountPhone] = React.useState("");
  const [jobs, setJobs] = React.useState<RecommendedJobItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [name, setName] = React.useState("");
  const [template, setTemplate] = React.useState("classic");
  const [origin, setOrigin] = React.useState("profile");
  const [targetJobId, setTargetJobId] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const [profileResult, meResult, jobsResult] = await Promise.allSettled([
        getProfile(),
        getMe(),
        listRecommendedJobs(),
      ]);
      if (cancelled) return;

      if (meResult.status === "fulfilled") {
        setFullName(meResult.value.fullName);
        setAccountEmail(meResult.value.email ?? "");
        setAccountPhone(meResult.value.phoneE164 ?? "");
      }
      if (profileResult.status === "fulfilled") {
        setProfile(profileResult.value);
      } else {
        setProfileError(true);
        setOrigin("blank");
      }
      if (jobsResult.status === "fulfilled") {
        setJobs(jobsResult.value.slice(0, 30));
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Informe um título para o currículo.");
      return;
    }
    if (origin === "profile" && !profile) {
      toast.error("Seu perfil ainda não pôde ser carregado. Escolha 'Começar em branco' ou tente novamente.");
      return;
    }
    setSaving(true);
    try {
      const contentJson =
        origin === "profile" && profile
          ? buildContentFromProfile(profile, { fullName, email: accountEmail, phone: accountPhone })
          : buildBlankContent(fullName);
      const id = await createResume({
        name: name.trim(),
        template,
        targetJobId: targetJobId || undefined,
        contentJson,
      });
      toast.success("Currículo criado.");
      router.push(`/app/curriculos/${id}/editor`);
    } catch (err) {
      const detail = err instanceof ApiException ? err.error.detail ?? err.error.title : null;
      toast.error(detail ?? "Não foi possível criar o currículo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center gap-3">
        <Link
          href="/app/curriculos"
          className="inline-flex h-9 w-9 items-center justify-center rounded border border-light-outline text-light-on-surface hover:bg-light-surface-container"
          aria-label="Voltar"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h2 className="font-headline text-headline-sm text-navy-900">Criar novo currículo</h2>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div>
            <h3 className="font-headline text-headline-sm text-navy-900">1. Nome e ponto de partida</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Dê um nome fácil de identificar e escolha se deseja preencher com os dados do seu perfil.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cv-titulo">Título do currículo *</Label>
              <Input
                id="cv-titulo"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Currículo Backend .NET — Foco Fintechs"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cv-origem">Importar conteúdo de</Label>
              <select
                id="cv-origem"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                disabled={profileError}
                className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none disabled:opacity-60"
              >
                {!profileError && (
                  <option value="profile">
                    Meu Perfil HireBridge ({profile?.completeness ?? 0}% completo)
                  </option>
                )}
                <option value="blank">Começar em branco</option>
              </select>
              {profileError && (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Não foi possível carregar seu perfil agora. O currículo será criado em branco.
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cv-vaga">Vaga-alvo (opcional)</Label>
              <select
                id="cv-vaga"
                value={targetJobId}
                onChange={(e) => setTargetJobId(e.target.value)}
                className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none"
              >
                <option value="">Nenhuma — currículo geral</option>
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title} · {job.companyName}
                    {job.matchScore !== undefined ? ` (${job.matchScore}% match)` : ""}
                  </option>
                ))}
              </select>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                A vaga-alvo orienta a análise ATS de palavras-chave.
              </p>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div>
            <h3 className="font-headline text-headline-sm text-navy-900">2. Escolha um template compatível com ATS</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Todos os modelos geram PDF com texto selecionável e leitura perfeita por sistemas de triagem.
            </p>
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
                  <input
                    type="radio"
                    name="template"
                    checked={template === t.id}
                    onChange={() => setTemplate(t.id)}
                    className="text-bridge-700"
                  />
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">{t.description}</p>
              </label>
            ))}
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <Link
            href="/app/curriculos"
            className="rounded border border-light-outline bg-light-surface px-4 py-2.5 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container"
          >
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
