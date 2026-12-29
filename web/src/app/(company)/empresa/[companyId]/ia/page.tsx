"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Copy, Sparkles } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiException } from "@/lib/api";
import {
  generateJobDescription,
  generateScreeningQuestions,
  generateCandidateSummary,
  getAiUsage,
  aiFeatureLabel,
  workModelLabel,
  seniorityLabel,
  type AiUsage,
} from "@/lib/company-api";

const selectClass =
  "rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none";

function parseSkills(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiException) {
    if (err.error.status === 402) return "Você atingiu o limite de créditos de IA do seu plano.";
    if (err.error.status === 503) return "O provedor de IA está indisponível no momento. Tente novamente em instantes.";
    if (err.error.detail || err.error.title) return err.error.detail ?? err.error.title;
  }
  return fallback;
}

interface ResultPanelProps {
  title: string;
  content: string;
  onClear: () => void;
}

function ResultPanel({ title, content, onClear }: ResultPanelProps) {
  function copy() {
    navigator.clipboard.writeText(content).then(
      () => toast.success("Conteúdo copiado."),
      () => toast.error("Não foi possível copiar.")
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded border border-light-outline-variant bg-light-surface-container-low p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-label text-label-md text-navy-900">{title}</h4>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={copy}>
            <Copy className="h-3.5 w-3.5" /> Copiar
          </Button>
          <button
            type="button"
            onClick={onClear}
            className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface"
          >
            Limpar
          </button>
        </div>
      </div>
      <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded bg-light-surface p-3 font-body text-body-sm text-light-on-surface">
        {content}
      </pre>
      <p className="font-body text-body-sm text-light-on-surface-variant">
        Conteúdo gerado por IA — revise antes de usar.
      </p>
    </div>
  );
}

export default function IaPage() {
  const params = useParams<{ companyId: string }>();

  // Uso de IA
  const [usage, setUsage] = React.useState<AiUsage | null>(null);
  const [usageLoading, setUsageLoading] = React.useState(true);
  const [usageError, setUsageError] = React.useState(false);

  const loadUsage = React.useCallback(async () => {
    setUsageLoading(true);
    try {
      const u = await getAiUsage();
      setUsage(u);
      setUsageError(false);
    } catch {
      setUsageError(true);
    } finally {
      setUsageLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const u = await getAiUsage();
        if (!active) return;
        setUsage(u);
        setUsageError(false);
      } catch {
        if (active) setUsageError(true);
      } finally {
        if (active) setUsageLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Gerador de descrição de vaga
  const [jobTitle, setJobTitle] = React.useState("");
  const [jobArea, setJobArea] = React.useState("");
  const [jobSeniority, setJobSeniority] = React.useState("pleno");
  const [jobWorkModel, setJobWorkModel] = React.useState("hybrid");
  const [jobSkills, setJobSkills] = React.useState("");
  const [jobTone, setJobTone] = React.useState("inclusive");
  const [jobLoading, setJobLoading] = React.useState(false);
  const [jobResult, setJobResult] = React.useState("");

  async function handleGenerateJobDescription(e: React.FormEvent) {
    e.preventDefault();
    if (!jobTitle.trim()) {
      toast.error("Informe o título da vaga.");
      return;
    }
    setJobLoading(true);
    try {
      const res = await generateJobDescription({
        title: jobTitle.trim(),
        area: jobArea.trim() || undefined,
        seniority: jobSeniority,
        workModel: jobWorkModel,
        skills: parseSkills(jobSkills),
        tone: jobTone,
        language: "pt-BR",
      });
      setJobResult(res.content);
      toast.success("Descrição gerada. Revise antes de usar.");
      void loadUsage();
    } catch (err) {
      toast.error(errorMessage(err, "Não foi possível gerar a descrição de vaga."));
    } finally {
      setJobLoading(false);
    }
  }

  // Perguntas de triagem
  const [qJobTitle, setQJobTitle] = React.useState("");
  const [qSkills, setQSkills] = React.useState("");
  const [qLoading, setQLoading] = React.useState(false);
  const [qResult, setQResult] = React.useState("");

  async function handleGenerateQuestions(e: React.FormEvent) {
    e.preventDefault();
    if (!qJobTitle.trim()) {
      toast.error("Informe o título da vaga.");
      return;
    }
    setQLoading(true);
    try {
      const res = await generateScreeningQuestions({
        jobTitle: qJobTitle.trim(),
        skills: parseSkills(qSkills),
      });
      setQResult(res.content);
      toast.success("Perguntas geradas. Revise antes de usar.");
      void loadUsage();
    } catch (err) {
      toast.error(errorMessage(err, "Não foi possível gerar as perguntas de triagem."));
    } finally {
      setQLoading(false);
    }
  }

  // Resumo de candidato
  const [candidateId, setCandidateId] = React.useState("");
  const [candidateJobDescription, setCandidateJobDescription] = React.useState("");
  const [candidateLoading, setCandidateLoading] = React.useState(false);
  const [candidateResult, setCandidateResult] = React.useState("");

  async function handleGenerateCandidateSummary(e: React.FormEvent) {
    e.preventDefault();
    const id = candidateId.trim();
    if (!id) {
      toast.error("Informe o ID do candidato.");
      return;
    }
    setCandidateLoading(true);
    try {
      const res = await generateCandidateSummary({
        candidateId: id,
        jobDescription: candidateJobDescription.trim() || undefined,
      });
      setCandidateResult(res.content);
      toast.success("Resumo gerado. Revise antes de usar.");
      void loadUsage();
    } catch (err) {
      toast.error(errorMessage(err, "Não foi possível gerar o resumo do candidato."));
    } finally {
      setCandidateLoading(false);
    }
  }

  return (
    <CompanyLayout title="Assistente de IA">
      <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-gutter-lg">
        <section className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-bridge-700" aria-hidden="true" />
            <h2 className="font-headline text-headline-md text-navy-900">Assistente de IA</h2>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Gere descrições de vagas, perguntas de triagem e resumos de candidatos com apoio de IA. Todo conteúdo é
            gerado por IA — revise antes de usar.
          </p>
        </section>

        {/* Uso de IA */}
        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-headline text-headline-sm text-navy-900">Uso de créditos de IA</h3>
            <Button type="button" variant="outline" size="sm" onClick={() => void loadUsage()} disabled={usageLoading}>
              {usageLoading ? "Atualizando..." : "Atualizar"}
            </Button>
          </div>
          {usageLoading && !usage ? (
            <p className="font-body text-body-sm text-light-on-surface-variant">Carregando uso de IA...</p>
          ) : usageError && !usage ? (
            <p role="alert" className="font-body text-body-sm text-danger">
              Não foi possível carregar o uso de IA.
            </p>
          ) : usage ? (
            <>
              <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                <article className="rounded border border-light-outline-variant bg-light-surface-container-low p-4">
                  <p className="font-label text-label-sm text-light-on-surface-variant">Créditos usados hoje</p>
                  <p className="font-headline text-headline-lg tabular-nums text-navy-900">
                    {usage.creditsUsedToday.toLocaleString("pt-BR")}
                  </p>
                </article>
                <article className="rounded border border-light-outline-variant bg-light-surface-container-low p-4">
                  <p className="font-label text-label-sm text-light-on-surface-variant">Créditos restantes</p>
                  <p className="font-headline text-headline-lg tabular-nums text-navy-900">
                    {usage.creditsRemaining.toLocaleString("pt-BR")}
                  </p>
                </article>
              </div>
              {usage.byFeature.length > 0 && (
                <div className="overflow-x-auto rounded border border-light-outline-variant">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-light-outline-variant bg-light-surface-container">
                        <th className="px-4 py-2.5 font-label text-label-md text-light-on-surface-variant">Recurso</th>
                        <th className="px-4 py-2.5 font-label text-label-md text-light-on-surface-variant">Usado</th>
                        <th className="px-4 py-2.5 font-label text-label-md text-light-on-surface-variant">Restante</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant">
                      {usage.byFeature.map((f) => (
                        <tr key={f.feature}>
                          <td className="px-4 py-2.5 font-body text-body-md text-light-on-surface">
                            {aiFeatureLabel(f.feature)}
                          </td>
                          <td className="px-4 py-2.5 font-body text-body-md tabular-nums text-light-on-surface">
                            {f.used.toLocaleString("pt-BR")}
                          </td>
                          <td className="px-4 py-2.5 font-body text-body-md tabular-nums text-light-on-surface">
                            {f.remaining.toLocaleString("pt-BR")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="font-body text-body-sm text-light-on-surface-variant">
                O saldo considera os limites diários do seu plano. Consulte{" "}
                <a href={`/empresa/${params.companyId}/plano`} className="text-bridge-700 hover:underline">
                  Plano e assinatura
                </a>{" "}
                para ver o limite total contratado.
              </p>
            </>
          ) : null}
        </section>

        {/* Gerador de descrição de vaga */}
        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div>
            <h3 className="font-headline text-headline-sm text-navy-900">Gerar descrição de vaga</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Informe os dados da vaga e receba uma sugestão de descrição completa para revisar.
            </p>
          </div>
          <form onSubmit={handleGenerateJobDescription} className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ia-job-title">Título da vaga *</Label>
              <Input
                id="ia-job-title"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Ex.: Desenvolvedor(a) Backend .NET"
                required
                disabled={jobLoading}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ia-job-area">Área</Label>
              <Input
                id="ia-job-area"
                value={jobArea}
                onChange={(e) => setJobArea(e.target.value)}
                placeholder="Ex.: Engenharia de Software"
                disabled={jobLoading}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ia-job-seniority">Senioridade</Label>
              <select
                id="ia-job-seniority"
                value={jobSeniority}
                onChange={(e) => setJobSeniority(e.target.value)}
                className={selectClass}
                disabled={jobLoading}
              >
                {["estagio", "junior", "pleno", "senior", "especialista", "lideranca"].map((s) => (
                  <option key={s} value={s}>{seniorityLabel(s)}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ia-job-model">Modelo de trabalho</Label>
              <select
                id="ia-job-model"
                value={jobWorkModel}
                onChange={(e) => setJobWorkModel(e.target.value)}
                className={selectClass}
                disabled={jobLoading}
              >
                {["onsite", "hybrid", "remote"].map((m) => (
                  <option key={m} value={m}>{workModelLabel(m)}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ia-job-skills">Competências (separadas por vírgula)</Label>
              <Input
                id="ia-job-skills"
                value={jobSkills}
                onChange={(e) => setJobSkills(e.target.value)}
                placeholder="Ex.: C#, .NET, SQL Server, Docker"
                disabled={jobLoading}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ia-job-tone">Tom da descrição</Label>
              <select
                id="ia-job-tone"
                value={jobTone}
                onChange={(e) => setJobTone(e.target.value)}
                className={selectClass}
                disabled={jobLoading}
              >
                <option value="inclusive">Inclusivo e acolhedor</option>
                <option value="formal">Formal e objetivo</option>
                <option value="casual">Descontraído</option>
              </select>
            </div>
            <div className="flex items-end md:col-span-2">
              <Button type="submit" disabled={jobLoading}>
                <Sparkles className="h-4 w-4" /> {jobLoading ? "Gerando..." : "Gerar descrição"}
              </Button>
            </div>
          </form>
          {jobResult && (
            <ResultPanel
              title="Descrição sugerida"
              content={jobResult}
              onClear={() => setJobResult("")}
            />
          )}
        </section>

        {/* Perguntas de triagem */}
        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div>
            <h3 className="font-headline text-headline-sm text-navy-900">Gerar perguntas de triagem</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Sugestões de perguntas para filtrar candidatos na candidatura.
            </p>
          </div>
          <form onSubmit={handleGenerateQuestions} className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ia-q-title">Título da vaga *</Label>
              <Input
                id="ia-q-title"
                value={qJobTitle}
                onChange={(e) => setQJobTitle(e.target.value)}
                placeholder="Ex.: Analista de Dados"
                required
                disabled={qLoading}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ia-q-skills">Competências (separadas por vírgula)</Label>
              <Input
                id="ia-q-skills"
                value={qSkills}
                onChange={(e) => setQSkills(e.target.value)}
                placeholder="Ex.: Python, SQL, Power BI"
                disabled={qLoading}
              />
            </div>
            <div className="flex items-end md:col-span-2">
              <Button type="submit" disabled={qLoading}>
                <Sparkles className="h-4 w-4" /> {qLoading ? "Gerando..." : "Gerar perguntas"}
              </Button>
            </div>
          </form>
          {qResult && (
            <ResultPanel
              title="Perguntas sugeridas"
              content={qResult}
              onClear={() => setQResult("")}
            />
          )}
        </section>

        {/* Resumo de candidato */}
        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div>
            <h3 className="font-headline text-headline-sm text-navy-900">Resumo de candidato</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Gere um resumo objetivo do perfil de um candidato para apoiar a triagem.
            </p>
          </div>
          <form onSubmit={handleGenerateCandidateSummary} className="grid grid-cols-1 gap-gutter-md md:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ia-candidate-id">ID do candidato *</Label>
              <Input
                id="ia-candidate-id"
                value={candidateId}
                onChange={(e) => setCandidateId(e.target.value)}
                placeholder="00000000-0000-0000-0000-000000000000"
                disabled={candidateLoading}
                className="font-mono"
              />
            </div>
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <Label htmlFor="ia-candidate-job">Descrição da vaga (opcional)</Label>
              <Input
                id="ia-candidate-job"
                value={candidateJobDescription}
                onChange={(e) => setCandidateJobDescription(e.target.value)}
                placeholder="Contexto da vaga para o resumo"
                disabled={candidateLoading}
              />
            </div>
            <div className="flex items-end md:col-span-3">
              <Button type="submit" disabled={candidateLoading}>
                <Sparkles className="h-4 w-4" /> {candidateLoading ? "Gerando..." : "Gerar resumo"}
              </Button>
            </div>
          </form>
          {candidateResult && (
            <ResultPanel
              title="Resumo sugerido"
              content={candidateResult}
              onClear={() => setCandidateResult("")}
            />
          )}
        </section>

        <p className="font-body text-body-sm text-light-on-surface-variant">
          Todo conteúdo gerado por IA é um rascunho e deve ser revisado pela equipe antes de ser publicado ou usado em
          decisões de contratação.
        </p>
      </div>
    </CompanyLayout>
  );
}
