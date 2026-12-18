"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getResume, analyzeResumeAts, type ResumeDetail, type AtsAnalysis } from "@/lib/candidate-api";

function bandLabel(score: number): string {
  if (score >= 85) return "Excelente (85–100)";
  if (score >= 70) return "Bom (70–84)";
  if (score >= 50) return "Atenção (50–69)";
  return "Crítico (0–49)";
}

export default function AnaliseAtsPage() {
  const params = useParams<{ id: string }>();
  const [resume, setResume] = React.useState<ResumeDetail | null>(null);
  const [analysis, setAnalysis] = React.useState<AtsAnalysis | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [analyzing, setAnalyzing] = React.useState(false);

  React.useEffect(() => {
    (async () => {
      try {
        const r = await getResume(params.id);
        setResume(r);
        if (r.atsReportJson) {
          try { setAnalysis(JSON.parse(r.atsReportJson)); } catch { /* ignore */ }
        }
      } catch {
        toast.error("Currículo não encontrado.");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id]);

  async function handleAnalyze() {
    setAnalyzing(true);
    try {
      const result = await analyzeResumeAts(params.id);
      setAnalysis(result);
      toast.success("Análise ATS atualizada.");
    } catch {
      toast.error("Não foi possível analisar o currículo.");
    } finally {
      setAnalyzing(false);
    }
  }

  if (loading || !resume) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  const dimensions = analysis?.dimensions;
  const total = analysis?.score ?? 0;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={`/app/curriculos/${resume.id}/editor`} className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
            <ArrowLeft className="h-4 w-4" /> Editor
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h1 className="font-headline text-title-lg text-navy-900">Análise ATS · {resume.name}</h1>
        </div>
        <Button type="button" onClick={handleAnalyze} disabled={analyzing}>
          {analyzing ? "Analisando..." : "Recalcular score"}
        </Button>
      </div>

      <section className="grid grid-cols-1 items-center gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl md:grid-cols-12">
        <div className="flex flex-col gap-2 md:col-span-4">
          <span className="font-label text-label-md text-light-on-surface-variant">Score ATS geral</span>
          <div className="flex items-baseline gap-3">
            <p className="font-display text-display-lg tabular-nums text-navy-900">{total}</p>
            <span className="rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm text-light-on-primary-container">
              {bandLabel(total)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:col-span-8">
          {dimensions && (
            <>
              {[
                { key: "parseability", label: "Parseabilidade", max: 25 },
                { key: "keywords", label: "Palavras-chave", max: 25 },
                { key: "experience", label: "Experiência", max: 20 },
                { key: "formatting", label: "Formatação", max: 15 },
                { key: "completeness", label: "Completude", max: 15 },
              ].map((d) => {
                const dim = dimensions[d.key as keyof typeof dimensions];
                const pct = Math.min(100, Math.round((dim.score / d.max) * 100));
                return (
                  <div key={d.key} className="flex flex-col gap-1">
                    <div className="flex justify-between font-body text-body-sm">
                      <span>{d.label}</span>
                      <span className="font-label text-label-sm tabular-nums text-navy-900">{dim.score} / {d.max}</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-light-surface-container">
                      <div className={`h-2 rounded-full ${pct >= 70 ? "bg-bridge-500" : "bg-coral-500"}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      </section>

      {analysis && analysis.issues.length > 0 && (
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
            {analysis.issues.map((issue, i) => (
              <article key={i} className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface-container-low p-4">
                <div className="max-w-xl">
                  <p className="font-title text-title-md text-navy-900">{issue.message}</p>
                  {issue.suggestion && <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">{issue.suggestion}</p>}
                </div>
                <span className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${issue.severity === "high" ? "bg-danger-bg text-light-on-surface" : "bg-warning-bg text-light-on-surface"}`}>
                  {issue.severity === "high" ? "Alta" : issue.severity === "medium" ? "Média" : "Baixa"}
                </span>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}