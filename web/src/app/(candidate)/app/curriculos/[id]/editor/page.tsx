"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getResume, updateResume, type ResumeDetail } from "@/lib/candidate-api";

interface ResumeContent {
  header?: { fullName?: string; headline?: string; city?: string; state?: string; linkedinUrl?: string; githubUrl?: string };
  summary?: string;
  experiences?: unknown[];
  education?: unknown[];
  skills?: unknown[];
  languages?: unknown[];
  certifications?: unknown[];
  projects?: unknown[];
}

export default function EditorCurriculoPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [resume, setResume] = React.useState<ResumeDetail | null>(null);
  const [content, setContent] = React.useState<ResumeContent>({});
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    (async () => {
      try {
        const r = await getResume(params.id);
        setResume(r);
        try {
          setContent(JSON.parse(r.contentJson || "{}"));
        } catch {
          setContent({});
        }
      } catch {
        toast.error("Currículo não encontrado.");
        router.push("/app/curriculos");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id, router]);

  async function handleSave() {
    if (!resume) return;
    setSaving(true);
    try {
      await updateResume(resume.id, {
        name: resume.name,
        template: resume.template,
        targetJobId: resume.targetJobId,
        contentJson: JSON.stringify(content),
      });
      toast.success("Currículo salvo.");
    } catch {
      toast.error("Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !resume) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando currículo...</p>;
  }

  const header = content.header ?? {};
  const fullName = header.fullName ?? "Seu Nome";
  const headline = header.headline ?? "";
  const location = [header.city, header.state].filter(Boolean).join(", ");
  const skills = (content.skills as { name?: string }[] | undefined)?.map((s) => s.name).filter(Boolean).join(", ") ?? "";

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/app/curriculos" className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
            <ArrowLeft className="h-4 w-4" /> Currículos
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h1 className="font-headline text-title-lg text-navy-900">{resume.name}</h1>
          <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">
            Template: {resume.template}
          </span>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <Link href={`/app/curriculos/${resume.id}/preview`} className="rounded border border-light-outline bg-light-surface px-3.5 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container">
            Preview
          </Link>
          <Button type="button" onClick={handleSave} disabled={saving}>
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
            {[
              { label: "Resumo profissional", count: content.summary ? "1 item" : "vazio", active: true },
              { label: "Experiência", count: `${content.experiences?.length ?? 0} itens` },
              { label: "Formação", count: `${content.education?.length ?? 0} itens` },
              { label: "Skills", count: `${content.skills?.length ?? 0} skills` },
              { label: "Idiomas", count: `${content.languages?.length ?? 0} idiomas` },
            ].map((s) => (
              <li key={s.label} className={`flex items-center justify-between gap-2 rounded border p-3 ${s.active ? "border-bridge-500 bg-light-primary-container/30" : "border-light-outline-variant bg-light-surface"}`}>
                <span className="font-title text-title-md text-navy-900">{s.label}</span>
                <span className="font-body text-body-sm tabular-nums text-light-on-surface-variant">{s.count}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-1.5 border-t border-light-outline-variant pt-3">
            <label className="font-label text-label-md text-light-on-surface">Resumo profissional</label>
            <Textarea
              rows={4}
              value={content.summary ?? ""}
              onChange={(e) => setContent({ ...content, summary: e.target.value })}
              placeholder="Resumo profissional..."
            />
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl shadow-sm lg:col-span-7">
          <header className="border-b border-light-outline-variant pb-3">
            <h2 className="font-headline text-headline-md text-navy-900">{fullName.toUpperCase()}</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {headline}{location ? ` · ${location}` : ""}
            </p>
          </header>
          {content.summary && (
            <div>
              <h3 className="mb-1.5 border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">Resumo</h3>
              <p className="font-body text-body-sm text-light-on-surface">{content.summary}</p>
            </div>
          )}
          <div>
            <h3 className="mb-1.5 border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">Experiência</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">{content.experiences?.length ?? 0} experiências cadastradas no perfil.</p>
          </div>
          <div>
            <h3 className="mb-1.5 border-b border-light-outline-variant pb-1 font-label text-label-md uppercase text-navy-900">Skills</h3>
            <p className="font-body text-body-sm text-light-on-surface">{skills || "Nenhuma skill cadastrada."}</p>
          </div>
        </section>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-4">
        <div className="flex flex-col gap-1">
          <span className="font-headline text-headline-sm tabular-nums text-navy-900">
            Score ATS: {resume.atsScore ?? "—"}
          </span>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Gere a análise ATS para ver sugestões acionáveis.
          </p>
        </div>
        <Link href={`/app/curriculos/${resume.id}/ats`} className="rounded bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-bridge-600">
          Ver análise completa
        </Link>
      </section>
    </div>
  );
}