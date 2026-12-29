"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Download, FileText, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getResume,
  generateResume,
  downloadResume,
  triggerBlobDownload,
  parseResumeContent,
  resumeTemplateName,
  type ResumeDetail,
  type ResumeDownloadFormat,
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

export default function PreviewCurriculoPage() {
  const params = useParams<{ id: string }>();
  const [resume, setResume] = React.useState<ResumeDetail | null>(null);
  const [content, setContent] = React.useState<ResumeContent>({});
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [downloading, setDownloading] = React.useState<ResumeDownloadFormat | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await getResume(params.id);
        if (cancelled) return;
        setResume(r);
        setContent(parseResumeContent(r.contentJson));
      } catch {
        if (!cancelled) setLoadError("Currículo não encontrado.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  async function handleDownload(format: ResumeDownloadFormat) {
    if (!resume) return;
    setDownloading(format);
    try {
      await generateResume(resume.id, [format]);
      const blob = await downloadResume(resume.id, format);
      const filename = `${fileBaseName(resume)}.${format}`;
      triggerBlobDownload(blob, filename);
      toast.success(`Download de ${filename} iniciado.`);
    } catch (err) {
      const detail = err instanceof Error && err.message ? err.message : null;
      toast.error(detail ?? `Não foi possível gerar o arquivo ${format.toUpperCase()}.`);
    } finally {
      setDownloading(null);
    }
  }

  if (loading) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  if (loadError || !resume) {
    return (
      <div className="flex flex-col gap-3 rounded-md border border-danger bg-light-surface p-gutter-lg">
        <p className="font-body text-body-md text-light-on-surface">{loadError ?? "Currículo não encontrado."}</p>
        <Link href="/app/curriculos" className="font-label text-label-md text-bridge-700 hover:underline">
          Voltar para currículos
        </Link>
      </div>
    );
  }

  const header = content.header ?? {};
  const fullName = (header.fullName || "Seu Nome").toUpperCase();
  const headline = header.headline ?? "";
  const contact = [
    header.email,
    header.phone,
    header.city && header.state ? `${header.city}, ${header.state}` : header.city,
    header.linkedinUrl,
    header.githubUrl,
    header.portfolioUrl,
  ]
    .filter(Boolean)
    .join(" · ");
  const baseName = fileBaseName(resume);
  const experiences = content.experiences ?? [];
  const education = content.education ?? [];
  const skills = content.skills ?? [];
  const languages = content.languages ?? [];
  const certifications = content.certifications ?? [];
  const projects = content.projects ?? [];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/app/curriculos/${resume.id}/editor`}
            className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar ao editor
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h1 className="font-headline text-title-lg text-navy-900">Preview do PDF · {resume.name}</h1>
          <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">
            {resumeTemplateName(resume.template, resume.templateName)}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleDownload("docx")}
            disabled={downloading !== null}
            aria-label={`Gerar e baixar ${baseName}.docx`}
          >
            {downloading === "docx" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            {downloading === "docx" ? "Gerando DOCX..." : "Baixar DOCX"}
          </Button>
          <Button
            type="button"
            onClick={() => handleDownload("pdf")}
            disabled={downloading !== null}
            aria-label={`Gerar e baixar ${baseName}.pdf`}
          >
            {downloading === "pdf" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {downloading === "pdf" ? "Gerando PDF..." : "Baixar PDF"}
          </Button>
        </div>
      </div>

      <p className="font-body text-body-sm text-light-on-surface-variant">
        Arquivos gerados:{" "}
        <span className="font-mono text-mono-md text-light-on-surface">{baseName}.pdf</span> e{" "}
        <span className="font-mono text-mono-md text-light-on-surface">{baseName}.docx</span>. Ao baixar, o currículo
        é gerado novamente com o conteúdo salvo no editor.
      </p>

      <main className="flex justify-center">
        <article className="flex w-full max-w-198.5 flex-col gap-6 border border-light-outline-variant bg-light-surface p-12 shadow-sm">
          <header className="flex flex-col gap-1 border-b-2 border-navy-900 pb-4">
            <h2 className="font-headline text-headline-lg text-navy-900">{fullName}</h2>
            {headline && <p className="font-title text-title-md text-light-on-surface">{headline}</p>}
            {contact && <p className="font-body text-body-sm text-light-on-surface-variant">{contact}</p>}
          </header>

          {content.summary && (
            <section className="flex flex-col gap-1.5">
              <h3 className="border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">
                Resumo
              </h3>
              <p className="whitespace-pre-line font-body text-body-md text-light-on-surface">{content.summary}</p>
            </section>
          )}

          {experiences.length > 0 && (
            <section className="flex flex-col gap-3">
              <h3 className="border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">
                Experiência
              </h3>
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
                    <p className="mt-1.5 whitespace-pre-line font-body text-body-md text-light-on-surface">
                      {exp.description}
                    </p>
                  )}
                </div>
              ))}
            </section>
          )}

          {education.length > 0 && (
            <section className="flex flex-col gap-1.5">
              <h3 className="border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">
                Formação
              </h3>
              {education.map((edu, i) => (
                <div key={i} className="flex items-baseline justify-between gap-2">
                  <p className="font-body text-body-md text-light-on-surface">
                    {edu.degree} · {edu.institution}
                  </p>
                  <span className="shrink-0 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                    {edu.startYear ?? ""}
                    {edu.startYear || edu.endYear ? " – " : ""}
                    {edu.endYear ?? ""}
                  </span>
                </div>
              ))}
            </section>
          )}

          {certifications.length > 0 && (
            <section className="flex flex-col gap-1.5">
              <h3 className="border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">
                Certificações
              </h3>
              {certifications.map((c, i) => (
                <p key={i} className="font-body text-body-md text-light-on-surface">
                  {c.name}
                  {c.issuer ? ` · ${c.issuer}` : ""}
                  {c.issueDate ? ` · ${c.issueDate}` : ""}
                </p>
              ))}
            </section>
          )}

          {skills.length > 0 && (
            <section className="flex flex-col gap-1.5">
              <h3 className="border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">
                Skills
              </h3>
              <p className="font-body text-body-md text-light-on-surface">
                {skills
                  .map((s) => s.name)
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </section>
          )}

          {languages.length > 0 && (
            <section className="flex flex-col gap-1.5">
              <h3 className="border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">
                Idiomas
              </h3>
              <p className="font-body text-body-md text-light-on-surface">
                {languages.map((l) => [l.language, l.proficiency].filter(Boolean).join(" (") + (l.proficiency ? ")" : "")).join(" · ")}
              </p>
            </section>
          )}

          {projects.length > 0 && (
            <section className="flex flex-col gap-1.5">
              <h3 className="border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">
                Projetos
              </h3>
              {projects.map((p, i) => (
                <div key={i}>
                  <p className="font-title text-title-md text-light-on-surface">{p.name}</p>
                  {p.description && <p className="font-body text-body-sm text-light-on-surface-variant">{p.description}</p>}
                </div>
              ))}
            </section>
          )}
        </article>
      </main>
    </div>
  );
}
