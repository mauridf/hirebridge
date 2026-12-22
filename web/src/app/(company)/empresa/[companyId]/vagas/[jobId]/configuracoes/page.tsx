"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  getJob,
  updateJobStages,
  type JobDetail,
  type JobStageInput,
} from "@/lib/company-api";

const STAGE_KINDS = ["screening", "interview", "assessment", "offer", "hired", "rejected", "talent_pool"];

export default function ConfiguracoesVagaPage() {
  const params = useParams<{ companyId: string; jobId: string }>();
  const router = useRouter();
  const [job, setJob] = React.useState<JobDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [stages, setStages] = React.useState<JobStageInput[]>([
    { name: "Triagem IA + Currículo", kind: "screening", sortOrder: 1, slaDays: 3 },
    { name: "Entrevista Cultural (RH)", kind: "interview", sortOrder: 2, slaDays: 5 },
    { name: "Entrevista Técnica (.NET)", kind: "interview", sortOrder: 3, slaDays: 5 },
    { name: "Proposta & Contratação", kind: "offer", sortOrder: 4, slaDays: 4 },
  ]);

  const [questions, setQuestions] = React.useState<{ id?: string; question: string; kind: string; isRequired: boolean; isKnockout: boolean }[]>([
    { question: "Possui experiência mínima de 3 anos com C# e .NET?", kind: "boolean", isRequired: true, isKnockout: true },
    { question: "Disponibilidade para modelo híbrido (2x/semana em SP)?", kind: "boolean", isRequired: true, isKnockout: false },
  ]);
  const [newQuestion, setNewQuestion] = React.useState("");
  const [newQuestionKnockout, setNewQuestionKnockout] = React.useState(false);

  const [visibility, setVisibility] = React.useState("public");
  const [autoFeedback, setAutoFeedback] = React.useState(true);
  const [highlightHighMatch, setHighlightHighMatch] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      try {
        const j = await getJob(params.jobId);
        setJob(j);
      } catch {
        toast.error("Vaga não encontrada.");
        router.push(`/empresa/${params.companyId}/vagas`);
      } finally {
        setLoading(false);
      }
    })();
  }, [params.jobId, params.companyId, router]);

  function updateStage(index: number, field: keyof JobStageInput, value: string | number) {
    setStages((prev) => prev.map((s, i) => i === index ? { ...s, [field]: value } : s));
  }

  function addStage() {
    setStages((prev) => [...prev, { name: "Nova etapa", kind: "interview", sortOrder: prev.length + 1, slaDays: 3 }]);
  }

  function addQuestion() {
    if (!newQuestion.trim()) return;
    setQuestions((prev) => [...prev, { question: newQuestion.trim(), kind: "boolean", isRequired: true, isKnockout: newQuestionKnockout }]);
    setNewQuestion("");
    setNewQuestionKnockout(false);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateJobStages(params.jobId, stages);
      toast.success("Configurações salvas.");
    } catch {
      toast.error("Não foi possível salvar as configurações.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !job) {
    return <p className="p-gutter-xl font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  return (
    <CompanyLayout title={job.title}>
      <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-gutter-lg">
        {/* Breadcrumb + status */}
        <div className="flex items-center gap-3">
          <Link href={`/empresa/${params.companyId}/vagas`} className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">Vagas</Link>
          <span className="text-light-on-surface-variant">/</span>
          <h2 className="truncate font-headline text-headline-sm text-navy-900">{job.title}</h2>
          <span className="rounded-full bg-success-bg px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">{job.status}</span>
        </div>

        {/* Sub-navegação */}
        <nav aria-label="Seções da vaga" className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3">
          <Link href={`/empresa/${params.companyId}/vagas/${params.jobId}/pipeline`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">Pipeline</Link>
          <Link href={`/empresa/${params.companyId}/vagas/${params.jobId}/metricas`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">Métricas da vaga</Link>
          <span className="rounded bg-light-primary-container px-3.5 py-1.5 font-label text-label-md text-light-on-primary-container">Configurações</span>
          <Link href={`/empresa/${params.companyId}/vagas/${params.jobId}/preview`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">Preview público</Link>
        </nav>

        <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg">
          {/* Etapas + SLA */}
          <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-headline text-headline-sm text-navy-900">Etapas do pipeline e SLA</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">Defina a sequência de fases e o prazo máximo de resposta.</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addStage}><Plus className="h-4 w-4" /> Adicionar etapa</Button>
            </div>
            <div className="flex flex-col gap-2.5">
              {stages.map((s, i) => (
                <div key={i} className="grid grid-cols-1 items-center gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-3.5 md:grid-cols-12">
                  <div className="md:col-span-5 flex items-center gap-2.5">
                    <span className="font-label text-label-lg text-navy-900">{i + 1}. {s.name}</span>
                  </div>
                  <div className="md:col-span-3 flex items-center gap-2">
                    <Label htmlFor={`sla-${i}`} className="font-body text-body-sm">SLA (dias):</Label>
                    <Input id={`sla-${i}`} type="number" value={s.slaDays ?? 3} onChange={(e) => updateStage(i, "slaDays", Number(e.target.value))} className="w-20" />
                  </div>
                  <div className="md:col-span-4 flex items-center justify-end gap-2">
                    <select value={s.kind} onChange={(e) => updateStage(i, "kind", e.target.value)} className="rounded border border-light-outline bg-light-surface px-2 py-1 font-body text-body-sm">
                      {STAGE_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Perguntas de triagem + Visibilidade */}
          <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
            <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-7">
              <h3 className="font-headline text-headline-sm text-navy-900">Perguntas de triagem</h3>
              <div className="flex flex-col gap-3">
                {questions.map((q, i) => (
                  <div key={i} className="flex items-start justify-between gap-3 rounded border border-light-outline-variant p-3.5">
                    <div>
                      <p className="font-label text-label-lg text-navy-900">{q.question}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Tipo: {q.kind} · {q.isKnockout ? "Eliminatória" : "Informativa"}
                      </p>
                    </div>
                    <button type="button" onClick={() => setQuestions(questions.filter((_, idx) => idx !== i))} className="text-light-on-surface-variant hover:text-danger" aria-label="Remover pergunta">
                      Remover
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-2 border-t border-light-outline-variant pt-3">
                <Input value={newQuestion} onChange={(e) => setNewQuestion(e.target.value)} placeholder="Nova pergunta de triagem..." />
                <div className="flex items-center gap-2">
                  <Checkbox checked={newQuestionKnockout} onCheckedChange={(v) => setNewQuestionKnockout(v === true)} />
                  <span className="font-body text-body-sm text-light-on-surface-variant">Eliminatória se resposta negativa</span>
                  <Button type="button" size="sm" onClick={addQuestion}><Plus className="h-4 w-4" /> Adicionar</Button>
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-5">
              <h3 className="font-headline text-headline-sm text-navy-900">Visibilidade e automação</h3>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="visibility">Status da publicação</Label>
                <select id="visibility" value={visibility} onChange={(e) => setVisibility(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none">
                  <option value="public">Publicada (Portal + Landing)</option>
                  <option value="unlisted">Privada (somente por link direto)</option>
                  <option value="paused">Pausada (não recebe candidaturas)</option>
                </select>
              </div>
              <label className="flex cursor-pointer items-start gap-2.5">
                <Checkbox checked={autoFeedback} onCheckedChange={(v) => setAutoFeedback(v === true)} />
                <span className="font-body text-body-sm text-light-on-surface">Enviar feedback automático ao reprovar</span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5">
                <Checkbox checked={highlightHighMatch} onCheckedChange={(v) => setHighlightHighMatch(v === true)} />
                <span className="font-body text-body-sm text-light-on-surface">Destacar candidatos com match &gt; 80%</span>
              </label>
            </section>
          </div>

          <div className="flex items-center justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => router.back()}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar configurações"}</Button>
          </div>
        </form>
      </div>
    </CompanyLayout>
  );
}