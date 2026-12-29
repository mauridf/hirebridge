"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, Sparkles, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getResume,
  analyzeResumeAts,
  listRecommendedJobs,
  atsDimensionScore,
  type ResumeDetail,
  type AtsAnalysis,
} from "@/lib/candidate-api";

const DIMENSIONS: { key: keyof AtsAnalysis["dimensions"]; label: string; max: number }[] = [
  { key: "parseability", label: "Parseabilidade", max: 25 },
  { key: "keywords", label: "Palavras-chave", max: 25 },
  { key: "experience", label: "Experiência", max: 20 },
  { key: "formatting", label: "Formatação", max: 15 },
  { key: "completeness", label: "Completude", max: 15 },
];

function bandLabel(score: number): string {
  if (score >= 85) return "Excelente (85–100)";
  if (score >= 70) return "Bom (70–84)";
  if (score >= 50) return "Atenção (50–69)";
  return "Crítico (0–49)";
}

function parseReport(json?: string): AtsAnalysis | null {
  if (!json) return null;
  try {
    return JSON.parse(json) as AtsAnalysis;
  } catch {
    return null;
  }
}

export default function AnaliseAtsPage() {
  const params = useParams<{ id: string }>();
  const [resume, setResume] = React.useState<ResumeDetail | null>(null);
  const [analysis, setAnalysis] = React.useState<AtsAnalysis | null>(null);
  const [targetJobTitle, setTargetJobTitle] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [analyzing, setAnalyzing] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await getResume(params.id);
        if (cancelled) return;
        setResume(r);
        const existing = parseReport(r.atsReportJson);
        if (existing) setAnalysis(existing);

        // Se o currículo tem vaga-alvo, tenta descobrir o título para exibir.
        if (r.targetJobId) {
          listRecommendedJobs()
            .then((jobs) => {
              if (cancelled) return;
              const found = jobs.find((j) => j.id === r.targetJobId);
              if (found) setTargetJobTitle(found.title);
            })
            .catch(() => {
              // título é opcional
            });
        }

        // Primeira visita sem relatório: calcula automaticamente (usando a vaga-alvo quando houver).
        if (!existing) {
          try {
            const result = await analyzeResumeAts(r.id, r.targetJobId);
            if (!cancelled) setAnalysis(result);
          } catch {
            // análise manual continua disponível pelo botão
          }
        }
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

  async function handleAnalyze() {
    if (!resume) return;
    setAnalyzing(true);
    try {
      const result = await analyzeResumeAts(resume.id, resume.targetJobId);
      setAnalysis(result);
      toast.success(resume.targetJobId ? "Análise ATS atualizada para a vaga-alvo." : "Análise ATS atualizada.");
    } catch {
      toast.error("Não foi possível analisar o currículo.");
    } finally {
      setAnalyzing(false);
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

  const dimensions = analysis?.dimensions;
  const total = analysis?.score ?? 0;
  const issues = analysis?.issues ?? [];
  const matched = analysis?.matchedKeywords ?? [];
  const missing = analysis?.missingKeywords ?? [];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/app/curriculos/${resume.id}/editor`}
            className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
          >
            <ArrowLeft className="h-4 w-4" /> Editor
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h1 className="font-headline text-title-lg text-navy-900">Análise ATS · {resume.name}</h1>
        </div>
        <Button type="button" onClick={handleAnalyze} disabled={analyzing}>
          {analyzing ? "Analisando..." : "Recalcular score"}
        </Button>
      </div>

      <section className="rounded-md border border-light-outline-variant bg-light-surface p-4">
        <p className="font-body text-body-md text-light-on-surface-variant">
          {resume.targetJobId ? (
            <>
              <strong className="text-navy-900">Vaga-alvo:</strong> {targetJobTitle ?? `vaga ${resume.targetJobId.slice(0, 8)}`}{" "}
              — as palavras-chave abaixo são comparadas com os requisitos dessa vaga.
            </>
          ) : (
            <>
              <strong className="text-navy-900">Currículo geral:</strong> sem vaga-alvo definida. As palavras-chave
              consideram as competências mais relevantes do seu perfil. Edite o currículo para associar uma vaga-alvo.
            </>
          )}
        </p>
      </section>

      <section className="grid grid-cols-1 items-center gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl md:grid-cols-12">
        <div className="flex flex-col gap-2 md:col-span-4">
          <span className="font-label text-label-md text-light-on-surface-variant">Score ATS geral</span>
          <div className="flex items-baseline gap-3">
            <p className="font-display text-display-lg tabular-nums text-navy-900">{analysis ? total : "—"}</p>
            {analysis && (
              <span className="rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm text-light-on-primary-container">
                {bandLabel(total)}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-8">
          {dimensions && (
            <>
              {DIMENSIONS.map((d) => {
                const score = atsDimensionScore(dimensions[d.key]);
                const pct = Math.min(100, Math.round((score / d.max) * 100));
                return (
                  <div key={d.key} className="flex flex-col gap-1">
                    <div className="flex justify-between font-body text-body-sm">
                      <span>{d.label}</span>
                      <span className="font-label text-label-sm tabular-nums text-navy-900">
                        {score} / {d.max}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-light-surface-container">
                      <div
                        className={`h-2 rounded-full ${pct >= 70 ? "bg-bridge-500" : "bg-coral-500"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </section>

      {analysis && (matched.length > 0 || missing.length > 0) && (
        <section className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2">
          <article className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <header className="flex items-center gap-2 border-b border-light-outline-variant pb-2">
              <CheckCircle2 className="h-4 w-4 text-success" />
              <h2 className="font-headline text-headline-sm text-navy-900">
                Palavras-chave encontradas ({matched.length})
              </h2>
            </header>
            {matched.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Nenhuma palavra-chave em comum foi encontrada ainda.
              </p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {matched.map((kw) => (
                  <li
                    key={kw}
                    className="rounded-full bg-success-bg px-2.5 py-1 font-label text-label-sm text-light-on-surface"
                  >
                    {kw}
                  </li>
                ))}
              </ul>
            )}
          </article>

          <article className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <header className="flex items-center gap-2 border-b border-light-outline-variant pb-2">
              <XCircle className="h-4 w-4 text-coral-500" />
              <h2 className="font-headline text-headline-sm text-navy-900">
                Palavras-chave ausentes ({missing.length})
              </h2>
            </header>
            {missing.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Todas as palavras-chave relevantes foram encontradas no currículo.
              </p>
            ) : (
              <>
                <ul className="flex flex-wrap gap-2">
                  {missing.map((kw) => (
                    <li
                      key={kw}
                      className="rounded-full bg-warning-bg px-2.5 py-1 font-label text-label-sm text-light-on-surface"
                    >
                      {kw}
                    </li>
                  ))}
                </ul>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Inclua apenas o que você realmente domina. Atualize suas competências no perfil para que apareçam
                  no currículo.
                </p>
              </>
            )}
          </article>
        </section>
      )}

      {analysis && issues.length > 0 && (
        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-bridge-700" />
              <h2 className="font-headline text-headline-sm text-navy-900">Sugestões para melhorar seu score</h2>
            </div>
            <span className="rounded-full bg-light-primary-container px-2.5 py-1 font-label text-label-sm text-light-on-primary-container">
              IA ética · Sem invenção de dados
            </span>
          </header>
          <div className="flex flex-col gap-3">
            {issues.map((issue, i) => (
              <article
                key={`${issue.code}-${i}`}
                className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface-container-low p-4"
              >
                <div className="max-w-xl">
                  <p className="font-title text-title-md text-navy-900">{issue.message}</p>
                  {issue.suggestion && (
                    <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{issue.suggestion}</p>
                  )}
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                    issue.severity === "high"
                      ? "bg-danger-bg text-light-on-surface"
                      : "bg-warning-bg text-light-on-surface"
                  }`}
                >
                  {issue.severity === "high" ? "Alta" : issue.severity === "medium" ? "Média" : "Baixa"}
                </span>
              </article>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-light-outline-variant pt-3">
            <Link
              href="/app/perfil/skills"
              className="rounded border border-light-outline bg-light-surface px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
            >
              Atualizar skills no perfil
            </Link>
            <Link
              href={`/app/curriculos/${resume.id}/editor`}
              className="rounded bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-bridge-600"
            >
              Editar currículo
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
