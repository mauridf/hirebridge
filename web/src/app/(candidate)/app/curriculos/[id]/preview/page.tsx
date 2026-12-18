"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getResume, generateResume, type ResumeDetail } from "@/lib/candidate-api";

interface ResumeContent {
  header?: { fullName?: string; headline?: string; city?: string; state?: string; linkedinUrl?: string; githubUrl?: string };
  summary?: string;
  experiences?: { companyName?: string; title?: string; startDate?: string; endDate?: string; isCurrent?: boolean; description?: string }[];
  education?: { institution?: string; degree?: string; startYear?: number; endYear?: number }[];
  skills?: { name?: string }[];
  languages?: { language?: string; proficiency?: string }[];
}

export default function PreviewCurriculoPage() {
  const params = useParams<{ id: string }>();
  const [resume, setResume] = React.useState<ResumeDetail | null>(null);
  const [content, setContent] = React.useState<ResumeContent>({});
  const [loading, setLoading] = React.useState(true);
  const [generating, setGenerating] = React.useState(false);

  React.useEffect(() => {
    (async () => {
      try {
        const r = await getResume(params.id);
        setResume(r);
        try { setContent(JSON.parse(r.contentJson || "{}")); } catch { setContent({}); }
      } catch {
        toast.error("Currículo não encontrado.");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id]);

  async function handleGenerate(format: "pdf" | "docx") {
    if (!resume) return;
    setGenerating(true);
    try {
      await generateResume(resume.id, [format]);
      toast.success(`Geração de ${format.toUpperCase()} iniciada. O download ficará disponível em instantes.`);
    } catch {
      toast.error("Não foi possível gerar o arquivo.");
    } finally {
      setGenerating(false);
    }
  }

  if (loading || !resume) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  const header = content.header ?? {};
  const fullName = (header.fullName ?? "Seu Nome").toUpperCase();
  const headline = header.headline ?? "";
  const contact = [header.city, header.state, header.linkedinUrl, header.githubUrl].filter(Boolean).join(" · ");

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={`/app/curriculos/${resume.id}/editor`} className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
            <ArrowLeft className="h-4 w-4" /> Voltar ao editor
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h1 className="font-headline text-title-lg text-navy-900">Preview fiel ao PDF · {resume.name}</h1>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <Button type="button" variant="outline" onClick={() => handleGenerate("docx")} disabled={generating}>
            <FileText className="h-4 w-4" /> Baixar DOCX
          </Button>
          <Button type="button" onClick={() => handleGenerate("pdf")} disabled={generating}>
            <Download className="h-4 w-4" /> Baixar PDF
          </Button>
        </div>
      </div>

      <main className="flex justify-center">
        <article className="flex w-full max-w-198.5 flex-col gap-6 border border-light-outline-variant bg-light-surface p-12 shadow-sm">
          <header className="flex flex-col gap-1 border-b-2 border-navy-900 pb-4">
            <h2 className="font-headline text-headline-lg text-navy-900">{fullName}</h2>
            {headline && <p className="font-title text-title-md text-light-on-surface">{headline}</p>}
            {contact && <p className="font-body text-body-sm text-light-on-surface-variant">{contact}</p>}
          </header>

          {content.summary && (
            <section className="flex flex-col gap-1.5">
              <h3 className="border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">Resumo</h3>
              <p className="font-body text-body-md text-light-on-surface">{content.summary}</p>
            </section>
          )}

          {content.experiences && content.experiences.length > 0 && (
            <section className="flex flex-col gap-3">
              <h3 className="border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">Experiência</h3>
              {content.experiences.map((exp, i) => (
                <div key={i}>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-title text-title-md text-light-on-surface">{exp.title} · {exp.companyName}</p>
                    <span className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                      {exp.startDate}{exp.isCurrent ? " – Atual" : exp.endDate ? ` – ${exp.endDate}` : ""}
                    </span>
                  </div>
                  {exp.description && <p className="mt-1.5 font-body text-body-md text-light-on-surface whitespace-pre-line">{exp.description}</p>}
                </div>
              ))}
            </section>
          )}

          {content.education && content.education.length > 0 && (
            <section className="flex flex-col gap-1.5">
              <h3 className="border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">Formação</h3>
              {content.education.map((edu, i) => (
                <div key={i} className="flex items-baseline justify-between gap-2">
                  <p className="font-body text-body-md text-light-on-surface">{edu.degree} · {edu.institution}</p>
                  <span className="font-body text-body-sm tabular-nums text-light-on-surface-variant">{edu.startYear} – {edu.endYear}</span>
                </div>
              ))}
            </section>
          )}

          {content.skills && content.skills.length > 0 && (
            <section className="flex flex-col gap-1.5">
              <h3 className="border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">Skills</h3>
              <p className="font-body text-body-md text-light-on-surface">{content.skills.map((s) => s.name).filter(Boolean).join(", ")}</p>
            </section>
          )}

          {content.languages && content.languages.length > 0 && (
            <section className="flex flex-col gap-1.5">
              <h3 className="border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">Idiomas</h3>
              <p className="font-body text-body-md text-light-on-surface">{content.languages.map((l) => `${l.language} (${l.proficiency})`).join(" · ")}</p>
            </section>
          )}
        </article>
      </main>
    </div>
  );
}