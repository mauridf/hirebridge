"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiException } from "@/lib/api";
import {
  getResume,
  updateResume,
  generateResume,
  downloadResume,
  triggerBlobDownload,
  parseResumeContent,
  resumeTemplateName,
  type ResumeDetail,
  type ResumeContent,
} from "@/lib/candidate-api";

function fileBaseName(resume: ResumeDetail): string {
  const slug = resume.name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return slug || `curriculo-${resume.id.slice(0, 8)}`;
}

export default function EditorCurriculoPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [resume, setResume] = React.useState<ResumeDetail | null>(null);
  const [content, setContent] = React.useState<ResumeContent>({});
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await getResume(params.id);
        if (cancelled) return;
        setResume(r);
        setContent(parseResumeContent(r.contentJson));
      } catch {
        if (!cancelled) {
          toast.error("Currículo não encontrado.");
          router.push("/app/curriculos");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id, router]);

  async function persist(): Promise<boolean> {
    if (!resume) return false;
    await updateResume(resume.id, {
      name: resume.name,
      template: resume.template,
      targetJobId: resume.targetJobId,
      contentJson: JSON.stringify(content),
    });
    return true;
  }

  async function handleSave() {
    if (!resume) return;
    setSaving(true);
    try {
      await persist();
      toast.success("Currículo salvo.");
    } catch (err) {
      const detail = err instanceof ApiException ? err.error.detail ?? err.error.title : null;
      toast.error(detail ?? "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleExport() {
    if (!resume) return;
    setExporting(true);
    try {
      await persist();
      await generateResume(resume.id, ["pdf"]);
      const blob = await downloadResume(resume.id, "pdf");
      const filename = `${fileBaseName(resume)}.pdf`;
      triggerBlobDownload(blob, filename);
      toast.success(`Exportação de ${filename} iniciada.`);
    } catch (err) {
      const detail = err instanceof Error && err.message ? err.message : null;
      toast.error(detail ?? "Não foi possível exportar o PDF.");
    } finally {
      setExporting(false);
    }
  }

  if (loading || !resume) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando currículo...</p>;
  }

  const header = content.header ?? {};
  const fullName = header.fullName || "Seu Nome";
  const headline = header.headline ?? "";
  const location = [header.city, header.state].filter(Boolean).join(", ");
  const contactLine = [header.email, header.phone, location, header.linkedinUrl, header.githubUrl]
    .filter(Boolean)
    .join(" · ");
  const experiences = content.experiences ?? [];
  const education = content.education ?? [];
  const skills = content.skills ?? [];
  const languages = content.languages ?? [];
  const certifications = content.certifications ?? [];
  const projects = content.projects ?? [];

  const sections = [
    { label: "Resumo profissional", count: content.summary ? "1 item" : "vazio" },
    { label: "Experiência", count: `${experiences.length} ${experiences.length === 1 ? "item" : "itens"}` },
    { label: "Formação", count: `${education.length} ${education.length === 1 ? "item" : "itens"}` },
    { label: "Skills", count: `${skills.length} ${skills.length === 1 ? "skill" : "skills"}` },
    { label: "Idiomas", count: `${languages.length} ${languages.length === 1 ? "idioma" : "idiomas"}` },
    { label: "Certificações", count: `${certifications.length} ${certifications.length === 1 ? "item" : "itens"}` },
  ];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/app/curriculos"
            className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
          >
            <ArrowLeft className="h-4 w-4" /> Currículos
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h1 className="font-headline text-title-lg text-navy-900">{resume.name}</h1>
          <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">
            Template: {resumeTemplateName(resume.template, resume.templateName)}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Link
            href={`/app/curriculos/${resume.id}/preview`}
            className="rounded border border-light-outline bg-light-surface px-3.5 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
          >
            Preview
          </Link>
          <Button type="button" variant="outline" onClick={handleExport} disabled={exporting || saving}>
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {exporting ? "Exportando..." : "Exportar PDF"}
          </Button>
          <Button type="button" onClick={handleSave} disabled={saving || exporting}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-5">
          <header className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-navy-900">Seções do currículo</h2>
          </header>

          <ul className="flex flex-col gap-2">
            {sections.map((s, i) => (
              <li
                key={s.label}
                className={`flex items-center justify-between gap-2 rounded border p-3 ${
                  i === 0 ? "border-bridge-500 bg-light-primary-container/30" : "border-light-outline-variant bg-light-surface"
                }`}
              >
                <span className="font-title text-title-md text-navy-900">{s.label}</span>
                <span className="font-body text-body-sm tabular-nums text-light-on-surface-variant">{s.count}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-3">
            <label htmlFor="cv-headline" className="font-label text-label-md text-light-on-surface">
              Título profissional
            </label>
            <Input
              id="cv-headline"
              value={headline}
              onChange={(e) =>
                setContent({ ...content, header: { ...(content.header ?? {}), headline: e.target.value } })
              }
              placeholder="Ex.: Desenvolvedora Backend .NET Pleno"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="cv-summary" className="font-label text-label-md text-light-on-surface">
              Resumo profissional
            </label>
            <Textarea
              id="cv-summary"
              rows={5}
              value={content.summary ?? ""}
              onChange={(e) => setContent({ ...content, summary: e.target.value })}
              placeholder="Resumo profissional..."
            />
          </div>

          <p className="rounded border border-light-outline-variant bg-light-surface-container-low p-3 font-body text-body-sm text-light-on-surface-variant">
            Experiências, formação, skills e idiomas vêm do seu perfil. Para alterar esses blocos, atualize as
            seções correspondentes em{" "}
            <Link href="/app/perfil" className="text-bridge-700 hover:underline">
              Meu perfil
            </Link>{" "}
            e crie um novo currículo.
          </p>
        </section>

        <section className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl shadow-sm lg:col-span-7">
          <header className="border-b-2 border-navy-900 pb-3">
            <h2 className="font-headline text-headline-md text-navy-900">{fullName.toUpperCase()}</h2>
            {headline && <p className="font-body text-body-md text-light-on-surface">{headline}</p>}
            {contactLine && <p className="font-body text-body-sm text-light-on-surface-variant">{contactLine}</p>}
          </header>

          {content.summary && (
            <div>
              <h3 className="mb-1.5 border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">
                Resumo
              </h3>
              <p className="whitespace-pre-line font-body text-body-sm text-light-on-surface">{content.summary}</p>
            </div>
          )}

          {experiences.length > 0 && (
            <div>
              <h3 className="mb-2 border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">
                Experiência
              </h3>
              <div className="flex flex-col gap-3">
                {experiences.map((exp, i) => (
                  <div key={i}>
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-title text-title-md text-light-on-surface">
                        {exp.title} · {exp.companyName}
                      </p>
                      <span className="shrink-0 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                        {exp.startDate}
                        {exp.isCurrent ? " – Atual" : exp.endDate ? ` – ${exp.endDate}` : ""}
                      </span>
                    </div>
                    {exp.description && (
                      <p className="mt-1 whitespace-pre-line font-body text-body-sm text-light-on-surface-variant">
                        {exp.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {education.length > 0 && (
            <div>
              <h3 className="mb-2 border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">
                Formação
              </h3>
              <div className="flex flex-col gap-1.5">
                {education.map((edu, i) => (
                  <div key={i} className="flex items-baseline justify-between gap-2">
                    <p className="font-body text-body-sm text-light-on-surface">
                      {edu.degree} · {edu.institution}
                    </p>
                    <span className="shrink-0 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                      {edu.startYear ?? ""}
                      {edu.startYear || edu.endYear ? " – " : ""}
                      {edu.endYear ?? ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {certifications.length > 0 && (
            <div>
              <h3 className="mb-2 border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">
                Certificações
              </h3>
              <ul className="flex flex-col gap-1">
                {certifications.map((c, i) => (
                  <li key={i} className="font-body text-body-sm text-light-on-surface">
                    {c.name}
                    {c.issuer ? ` · ${c.issuer}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {skills.length > 0 && (
            <div>
              <h3 className="mb-1.5 border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">
                Skills
              </h3>
              <p className="font-body text-body-sm text-light-on-surface">
                {skills
                  .map((s) => s.name)
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>
          )}

          {languages.length > 0 && (
            <div>
              <h3 className="mb-1.5 border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">
                Idiomas
              </h3>
              <p className="font-body text-body-sm text-light-on-surface">
                {languages
                  .map((l) => [l.language, l.proficiency].filter(Boolean).join(" — "))
                  .join(" · ")}
              </p>
            </div>
          )}

          {projects.length > 0 && (
            <div>
              <h3 className="mb-2 border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">
                Projetos
              </h3>
              <div className="flex flex-col gap-2">
                {projects.map((p, i) => (
                  <div key={i}>
                    <p className="font-title text-title-md text-light-on-surface">{p.name}</p>
                    {p.description && (
                      <p className="font-body text-body-sm text-light-on-surface-variant">{p.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {!content.summary &&
            experiences.length === 0 &&
            education.length === 0 &&
            skills.length === 0 &&
            languages.length === 0 && (
              <p className="rounded border border-dashed border-light-outline-variant p-4 font-body text-body-sm text-light-on-surface-variant">
                Este currículo ainda está vazio. Preencha o título e o resumo ao lado ou crie um novo currículo a
                partir do seu perfil.
              </p>
            )}
        </section>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-4">
        <div className="flex flex-col gap-1">
          <span className="font-headline text-headline-sm tabular-nums text-navy-900">
            Score ATS: {resume.atsScore ?? "—"}
          </span>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Gere a análise ATS para ver sugestões acionáveis e palavras-chave da vaga-alvo.
          </p>
        </div>
        <Link
          href={`/app/curriculos/${resume.id}/ats`}
          className="rounded bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-bridge-600"
        >
          Ver análise completa
        </Link>
      </section>
    </div>
  );
}
