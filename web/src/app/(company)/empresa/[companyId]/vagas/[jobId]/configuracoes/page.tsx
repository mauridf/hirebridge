"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  getJob,
  updateJobStages,
  addScreeningQuestion,
  removeScreeningQuestion,
  jobStatusLabel,
  jobStatusColor,
  stageKindLabel,
  screeningQuestionKindLabel,
  type JobDetail,
  type JobStageInput,
  type ScreeningQuestionDto,
} from "@/lib/company-api";

const STAGE_KINDS = ["screening", "interview", "assessment", "offer", "hired", "rejected", "talent_pool"];
const QUESTION_KINDS = ["text", "single_choice", "multi_choice", "boolean", "number"];

const selectClass =
  "rounded border border-light-outline bg-light-surface px-2.5 py-1.5 font-body text-body-sm focus:border-bridge-500 focus:outline-none";

export default function ConfiguracoesVagaPage() {
  const params = useParams<{ companyId: string; jobId: string }>();
  const router = useRouter();
  const [job, setJob] = React.useState<JobDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [stages, setStages] = React.useState<JobStageInput[]>([]);

  const [questions, setQuestions] = React.useState<ScreeningQuestionDto[]>([]);
  const [newQuestion, setNewQuestion] = React.useState("");
  const [newQuestionKind, setNewQuestionKind] = React.useState("text");
  const [newQuestionOptions, setNewQuestionOptions] = React.useState("");
  const [newQuestionRequired, setNewQuestionRequired] = React.useState(true);
  const [newQuestionKnockout, setNewQuestionKnockout] = React.useState(false);
  const [newQuestionExpected, setNewQuestionExpected] = React.useState("");
  const [savingQuestion, setSavingQuestion] = React.useState(false);

  React.useEffect(() => {
    let active = true;

    (async () => {
      try {
        const j = await getJob(params.jobId);
        if (!active) return;
        setJob(j);
        const jobStages = Array.isArray(j.stages) ? j.stages : [];
        setStages(
          [...jobStages]
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
            .map((s, idx) => ({
              name: s.name,
              kind: s.kind,
              sortOrder: idx + 1,
              slaDays: s.slaDays ?? undefined,
            }))
        );
        const jobQuestions = Array.isArray(j.screeningQuestions) ? j.screeningQuestions : [];
        setQuestions(
          [...jobQuestions].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        );
      } catch {
        if (active) {
          toast.error("Vaga não encontrada.");
          router.push(`/empresa/${params.companyId}/vagas`);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [params.jobId, params.companyId, router]);

  function updateStage(index: number, field: keyof JobStageInput, value: string | number) {
    setStages((prev) => prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)));
  }

  function addStage() {
    setStages((prev) => [
      ...prev,
      { name: "", kind: "interview", sortOrder: prev.length + 1 },
    ]);
  }

  function removeStage(index: number) {
    setStages((prev) =>
      prev.filter((_, i) => i !== index).map((s, i) => ({ ...s, sortOrder: i + 1 }))
    );
  }

  function moveStage(index: number, dir: -1 | 1) {
    setStages((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((s, i) => ({ ...s, sortOrder: i + 1 }));
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = stages
      .map((s, i) => ({
        name: s.name.trim(),
        kind: s.kind,
        sortOrder: i + 1,
        slaDays: s.slaDays && s.slaDays > 0 ? s.slaDays : undefined,
      }))
      .filter((s) => s.name.length > 0);
    if (cleaned.length === 0) {
      toast.error("Adicione pelo menos uma etapa com nome.");
      return;
    }
    setSaving(true);
    try {
      await updateJobStages(params.jobId, cleaned);
      toast.success("Etapas salvas.");
      const j = await getJob(params.jobId).catch(() => null);
      if (j) setJob(j);
    } catch {
      toast.error("Não foi possível salvar as etapas.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddQuestion() {
    if (!newQuestion.trim()) {
      toast.error("Informe o enunciado da pergunta.");
      return;
    }
    const isChoice = newQuestionKind === "single_choice" || newQuestionKind === "multi_choice";
    if (isChoice && !newQuestionOptions.trim()) {
      toast.error("Informe as opções de resposta separadas por vírgula.");
      return;
    }
    setSavingQuestion(true);
    try {
      const id = await addScreeningQuestion(params.jobId, {
        question: newQuestion.trim(),
        kind: newQuestionKind,
        options: isChoice ? newQuestionOptions.trim() : undefined,
        isRequired: newQuestionRequired,
        isKnockout: newQuestionKnockout,
        expectedAnswer: newQuestionKnockout && newQuestionExpected.trim() ? newQuestionExpected.trim() : undefined,
        sortOrder: questions.length + 1,
      });
      setQuestions((prev) => [
        ...prev,
        {
          id,
          question: newQuestion.trim(),
          kind: newQuestionKind,
          options: isChoice ? newQuestionOptions.trim() : undefined,
          isRequired: newQuestionRequired,
          isKnockout: newQuestionKnockout,
          expectedAnswer: newQuestionKnockout && newQuestionExpected.trim() ? newQuestionExpected.trim() : undefined,
          sortOrder: questions.length + 1,
        },
      ]);
      setNewQuestion("");
      setNewQuestionOptions("");
      setNewQuestionExpected("");
      setNewQuestionKnockout(false);
      setNewQuestionRequired(true);
      setNewQuestionKind("text");
      toast.success("Pergunta adicionada.");
    } catch {
      toast.error("Não foi possível adicionar a pergunta.");
    } finally {
      setSavingQuestion(false);
    }
  }

  async function handleRemoveQuestion(id: string) {
    if (!window.confirm("Remover esta pergunta de triagem?")) return;
    try {
      await removeScreeningQuestion(params.jobId, id);
      setQuestions((prev) => prev.filter((q) => q.id !== id));
      toast.success("Pergunta removida.");
    } catch {
      toast.error("Não foi possível remover a pergunta.");
    }
  }

  if (loading || !job) {
    return <p className="p-gutter-xl font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  const isChoiceKind = newQuestionKind === "single_choice" || newQuestionKind === "multi_choice";
  const base = `/empresa/${params.companyId}/vagas/${params.jobId}`;

  return (
    <CompanyLayout title={job.title}>
      <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-gutter-lg">
        {/* Breadcrumb + status */}
        <div className="flex flex-wrap items-center gap-3">
          <Link href={`/empresa/${params.companyId}/vagas`} className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">Vagas</Link>
          <span className="text-light-on-surface-variant">/</span>
          <h2 className="truncate font-headline text-headline-sm text-navy-900">{job.title}</h2>
          <span className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${jobStatusColor(job.status)}`}>
            {jobStatusLabel(job.status)}
          </span>
          <Link href={`${base}/editar`} className="ml-auto font-label text-label-md text-bridge-700 hover:underline">
            Editar vaga
          </Link>
        </div>

        {/* Sub-navegação */}
        <nav aria-label="Seções da vaga" className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3">
          <Link href={`${base}/pipeline`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">Pipeline</Link>
          <Link href={`${base}/candidatos`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">Candidatos</Link>
          <Link href={`${base}/metricas`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">Métricas da vaga</Link>
          <span className="rounded bg-light-primary-container px-3.5 py-1.5 font-label text-label-md text-light-on-primary-container">Configurações</span>
          <Link href={`${base}/preview`} className="rounded px-3.5 py-1.5 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface">Preview público</Link>
        </nav>

        <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg">
          {/* Etapas + SLA */}
          <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-headline text-headline-sm text-navy-900">Etapas do pipeline e SLA</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">Defina a sequência de fases e o prazo máximo de resposta.</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addStage}>
                <Plus className="h-4 w-4" /> Adicionar etapa
              </Button>
            </div>
            {stages.length === 0 ? (
              <p className="rounded border border-dashed border-light-outline-variant p-4 font-body text-body-sm text-light-on-surface-variant">
                Nenhuma etapa configurada ainda. Adicione as etapas do processo seletivo desta vaga.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {stages.map((s, i) => (
                  <div key={i} className="grid grid-cols-1 items-end gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-3.5 md:grid-cols-12">
                    <div className="flex flex-col gap-1 md:col-span-5">
                      <Label htmlFor={`stage-name-${i}`} className="font-body text-body-sm">Etapa {i + 1}</Label>
                      <Input
                        id={`stage-name-${i}`}
                        value={s.name}
                        onChange={(e) => updateStage(i, "name", e.target.value)}
                        placeholder="Ex.: Entrevista técnica"
                      />
                    </div>
                    <div className="flex flex-col gap-1 md:col-span-2">
                      <Label htmlFor={`sla-${i}`} className="font-body text-body-sm">SLA (dias)</Label>
                      <Input
                        id={`sla-${i}`}
                        type="number"
                        min={0}
                        value={s.slaDays ?? ""}
                        onChange={(e) => updateStage(i, "slaDays", e.target.value === "" ? 0 : Number(e.target.value))}
                        placeholder="—"
                      />
                    </div>
                    <div className="flex flex-col gap-1 md:col-span-3">
                      <Label htmlFor={`stage-kind-${i}`} className="font-body text-body-sm">Tipo</Label>
                      <select
                        id={`stage-kind-${i}`}
                        value={s.kind}
                        onChange={(e) => updateStage(i, "kind", e.target.value)}
                        className={selectClass}
                      >
                        {STAGE_KINDS.map((k) => (
                          <option key={k} value={k}>{stageKindLabel(k)}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-end gap-1 md:col-span-2">
                      <button
                        type="button"
                        onClick={() => moveStage(i, -1)}
                        disabled={i === 0}
                        aria-label={`Mover etapa ${s.name || i + 1} para cima`}
                        className="rounded border border-light-outline bg-light-surface p-1.5 text-light-on-surface hover:bg-light-surface-container disabled:opacity-40"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveStage(i, 1)}
                        disabled={i === stages.length - 1}
                        aria-label={`Mover etapa ${s.name || i + 1} para baixo`}
                        className="rounded border border-light-outline bg-light-surface p-1.5 text-light-on-surface hover:bg-light-surface-container disabled:opacity-40"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeStage(i)}
                        aria-label={`Remover etapa ${s.name || i + 1}`}
                        className="rounded border border-light-outline bg-light-surface p-1.5 text-light-on-surface-variant hover:border-danger hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Perguntas de triagem + Status */}
          <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
            <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-7">
              <div>
                <h3 className="font-headline text-headline-sm text-navy-900">Perguntas de triagem</h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Perguntas exibidas ao candidato no formulário de candidatura.
                </p>
              </div>
              {questions.length === 0 ? (
                <p className="rounded border border-dashed border-light-outline-variant p-4 font-body text-body-sm text-light-on-surface-variant">
                  Nenhuma pergunta de triagem cadastrada.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {questions.map((q) => (
                    <div key={q.id} className="flex items-start justify-between gap-3 rounded border border-light-outline-variant p-3.5">
                      <div>
                        <p className="font-label text-label-lg text-navy-900">{q.question}</p>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Tipo: {screeningQuestionKindLabel(q.kind)} ·{" "}
                          {q.isRequired ? "Obrigatória" : "Opcional"} ·{" "}
                          {q.isKnockout ? "Eliminatória" : "Informativa"}
                        </p>
                        {q.options && (
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            Opções: {q.options}
                          </p>
                        )}
                        {q.expectedAnswer && (
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            Resposta esperada: {q.expectedAnswer}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveQuestion(q.id)}
                        className="inline-flex shrink-0 items-center gap-1 font-label text-label-sm text-light-on-surface-variant hover:text-danger"
                        aria-label={`Remover pergunta: ${q.question}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remover
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-light-outline-variant pt-3">
                <h4 className="font-label text-label-md text-navy-900">Nova pergunta</h4>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="new-question">Enunciado</Label>
                  <Input
                    id="new-question"
                    value={newQuestion}
                    onChange={(e) => setNewQuestion(e.target.value)}
                    placeholder="Ex.: Possui experiência com C# e .NET?"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="new-question-kind">Tipo de resposta</Label>
                    <select
                      id="new-question-kind"
                      value={newQuestionKind}
                      onChange={(e) => setNewQuestionKind(e.target.value)}
                      className={selectClass}
                    >
                      {QUESTION_KINDS.map((k) => (
                        <option key={k} value={k}>{screeningQuestionKindLabel(k)}</option>
                      ))}
                    </select>
                  </div>
                  {isChoiceKind && (
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="new-question-options">Opções (separadas por vírgula)</Label>
                      <Input
                        id="new-question-options"
                        value={newQuestionOptions}
                        onChange={(e) => setNewQuestionOptions(e.target.value)}
                        placeholder="Sim, Não, Talvez"
                      />
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-5">
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <Checkbox checked={newQuestionRequired} onCheckedChange={(v) => setNewQuestionRequired(v === true)} />
                    <span className="font-body text-body-sm text-light-on-surface">Obrigatória</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2">
                    <Checkbox checked={newQuestionKnockout} onCheckedChange={(v) => setNewQuestionKnockout(v === true)} />
                    <span className="font-body text-body-sm text-light-on-surface">Eliminatória</span>
                  </label>
                </div>
                {newQuestionKnockout && (
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="new-question-expected">Resposta considerada aprovada (opcional)</Label>
                    <Input
                      id="new-question-expected"
                      value={newQuestionExpected}
                      onChange={(e) => setNewQuestionExpected(e.target.value)}
                      placeholder="Ex.: Sim"
                    />
                  </div>
                )}
                <div className="flex justify-end">
                  <Button type="button" size="sm" onClick={handleAddQuestion} disabled={savingQuestion}>
                    <Plus className="h-4 w-4" /> {savingQuestion ? "Adicionando..." : "Adicionar pergunta"}
                  </Button>
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-5">
              <h3 className="font-headline text-headline-sm text-navy-900">Publicação</h3>
              <dl className="flex flex-col gap-2 font-body text-body-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-light-on-surface-variant">Status atual</dt>
                  <dd>
                    <span className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${jobStatusColor(job.status)}`}>
                      {jobStatusLabel(job.status)}
                    </span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-light-on-surface-variant">Visibilidade</dt>
                  <dd className="font-label text-label-md text-light-on-surface">
                    {job.visibility === "unlisted" ? "Privada (somente por link direto)" : "Pública (Portal + Landing)"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-light-on-surface-variant">Vagas disponíveis</dt>
                  <dd className="font-label text-label-md tabular-nums text-light-on-surface">{job.vacanciesCount}</dd>
                </div>
              </dl>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Para alterar visibilidade, faixa salarial ou status de publicação, use o editor da vaga e o preview público.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`${base}/editar`}
                  className="rounded border border-light-outline bg-light-surface px-3.5 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
                >
                  Editar vaga
                </Link>
                <Link
                  href={`${base}/preview`}
                  className="rounded border border-light-outline bg-light-surface px-3.5 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
                >
                  Preview público
                </Link>
              </div>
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
