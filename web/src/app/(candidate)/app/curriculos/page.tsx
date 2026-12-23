"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Plus, Upload, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  listResumes,
  deleteResume,
  type ResumeListItem,
} from "@/lib/candidate-api";

function atsBand(score?: number): { label: string; className: string } {
  if (!score) return { label: "Sem score", className: "bg-light-surface-container text-light-on-surface-variant" };
  if (score >= 85) return { label: `ATS ${score}%`, className: "bg-success-bg text-light-on-surface" };
  if (score >= 70) return { label: `ATS ${score}%`, className: "bg-success-bg text-light-on-surface" };
  if (score >= 50) return { label: `ATS ${score}%`, className: "bg-warning-bg text-light-on-surface" };
  return { label: `ATS ${score}%`, className: "bg-danger-bg text-light-on-surface" };
}

export default function CurriculosPage() {
  const [resumes, setResumes] = React.useState<ResumeListItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  async function load() {
    setLoading(true);
    try {
      const list = await listResumes();
      setResumes(list);
    } catch {
      toast.error("Não foi possível carregar os currículos.");
      setResumes([]);
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await listResumes();
        if (!cancelled) setResumes(list);
      } catch {
        if (!cancelled) {
          toast.error("Não foi possível carregar os currículos.");
          setResumes([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleDelete(id: string) {
    try {
      await deleteResume(id);
      await load();
      toast.success("Currículo removido.");
    } catch {
      toast.error("Não foi possível remover.");
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-1">
          <h2 className="font-headline text-headline-md text-navy-900">Versões otimizadas para ATS</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Crie versões direcionadas para cada vaga e acompanhe a pontuação antes de enviar sua candidatura.
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <Link
            href="/app/curriculos/importar"
            className="inline-flex items-center gap-1.5 rounded border border-light-outline bg-light-surface px-4 py-2 font-label text-label-md text-navy-900 hover:bg-light-surface-container"
          >
            <Upload className="h-4 w-4" /> Importar PDF
          </Link>
          <Link
            href="/app/curriculos/novo"
            className="inline-flex items-center gap-1.5 rounded bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-bridge-600"
          >
            <Plus className="h-4 w-4" /> Novo currículo
          </Link>
        </div>
      </section>

      {loading && (
        <p className="font-body text-body-sm text-light-on-surface-variant">Carregando currículos...</p>
      )}

      {!loading && resumes.length === 0 && (
        <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <p className="font-body text-body-md text-light-on-surface-variant">
            Você ainda não criou nenhum currículo. Crie um novo a partir do seu perfil ou importe um PDF/DOCX existente.
          </p>
        </section>
      )}

      {!loading && resumes.length > 0 && (
        <section className="grid grid-cols-1 items-stretch gap-gutter-md lg:grid-cols-3">
          {resumes.map((r) => {
            const band = atsBand(r.atsScore);
            return (
              <article key={r.id} className="flex h-full flex-col justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    {r.isPrimary ? (
                      <span className="rounded bg-light-primary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-primary-container">
                        Principal
                      </span>
                    ) : (
                      <span className="rounded bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">
                        {r.targetJobId ? "Vaga-alvo" : "Geral"}
                      </span>
                    )}
                    <span className={`rounded px-2.5 py-0.5 font-label text-label-sm tabular-nums ${band.className}`}>
                      {band.label}
                    </span>
                  </div>
                  <h3 className="font-headline text-headline-sm text-navy-900">{r.name}</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {r.templateName ?? `Modelo ${r.template}`}
                    {r.pages ? ` · ${r.pages} página${r.pages === 1 ? "" : "s"}` : ""}
                    {" · "}Atualizado em {new Date(r.updatedAt).toLocaleDateString("pt-BR")}
                  </p>
                </div>
                <div className="flex flex-col gap-3 border-t border-light-outline-variant pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/app/curriculos/${r.id}/editor`}
                      className="rounded bg-navy-900 px-3 py-1.5 font-label text-label-sm text-dark-on-surface hover:bg-navy-700"
                    >
                      Editar
                    </Link>
                    <Link
                      href={`/app/curriculos/${r.id}/ats`}
                      className="rounded border border-light-outline px-3 py-1.5 font-label text-label-sm text-navy-900 hover:bg-light-surface-container"
                    >
                      Analisar ATS
                    </Link>
                    <Link
                      href={`/app/curriculos/${r.id}/preview`}
                      className="rounded border border-light-outline px-3 py-1.5 font-label text-label-sm text-navy-900 hover:bg-light-surface-container"
                    >
                      PDF
                    </Link>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleDelete(r.id)}
                      aria-label={`Remover ${r.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  {(r.usedInApplications !== undefined && r.usedInApplications > 0) ||
                  r.sentToCompany ||
                  (r.pendingSuggestions !== undefined && r.pendingSuggestions > 0) ? (
                    <div className="flex flex-wrap items-center gap-2">
                      {r.usedInApplications !== undefined && r.usedInApplications > 0 && (
                        <span className="font-label text-label-sm text-bridge-700">Usado em {r.usedInApplications} candidaturas ativas</span>
                      )}
                      {r.sentToCompany && (
                        <span className="font-label text-label-sm text-bridge-700">Enviado para {r.sentToCompany}</span>
                      )}
                      {r.pendingSuggestions !== undefined && r.pendingSuggestions > 0 && (
                        <span className="font-label text-label-sm text-light-on-surface-variant">Rascunho · {r.pendingSuggestions} sugestões pendentes</span>
                      )}
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </section>
      )}

      <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="flex max-w-2xl items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-light-primary-container text-light-on-primary-container">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h3 className="font-label text-label-lg text-navy-900">Otimize para uma vaga específica</h3>
              <span className="rounded bg-light-primary-container px-2 py-0.5 font-label text-label-sm text-light-on-primary-container">IA</span>
            </div>
            <p className="text-pretty font-body text-body-md text-light-on-surface-variant">
              Duplique seu currículo principal e compare com a descrição da vaga para destacar palavras-chave que faltam antes de enviar.
            </p>
          </div>
        </div>
        <Link
          href="/app/recomendadas"
          className="rounded border border-light-outline bg-light-surface px-4 py-2 font-label text-label-md text-navy-900 hover:bg-light-surface-container"
        >
          Comparar com vaga
        </Link>
      </section>
    </div>
  );
}