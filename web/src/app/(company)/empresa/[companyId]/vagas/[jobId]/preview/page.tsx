"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Bookmark, Share2, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getJob,
  publishJob,
  workModelLabel,
  seniorityLabel,
  contractTypeLabel,
  formatSalaryCents,
  type JobDetail,
} from "@/lib/company-api";

export default function PreviewVagaPage() {
  const params = useParams<{ companyId: string; jobId: string }>();
  const router = useRouter();
  const [job, setJob] = React.useState<JobDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [publishing, setPublishing] = React.useState(false);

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

  async function handlePublish() {
    if (!job) return;
    setPublishing(true);
    try {
      await publishJob(job.id);
      toast.success("Vaga publicada! A landing page já está no ar.");
      router.push(`/empresa/${params.companyId}/vagas`);
    } catch {
      toast.error("Não foi possível publicar a vaga.");
    } finally {
      setPublishing(false);
    }
  }

  if (loading || !job) {
    return <p className="p-gutter-xl font-body text-body-sm text-light-on-surface-variant">Carregando preview...</p>;
  }

  return (
    <div className="min-h-screen bg-light-surface-container-low">
      {/* Barra fixa de Preview (navy) */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-gutter-md border-b border-dark-outline bg-navy-900 px-gutter-lg text-dark-on-surface">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-dark-primary-container px-3 py-1 font-label text-label-sm text-dark-on-primary-container">
            <Eye className="h-4 w-4" /> Modo preview
          </span>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            É exatamente assim que o candidato verá esta vaga após a publicação.
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <Link href={`/empresa/${params.companyId}/vagas/${job.id}/editar`} className="rounded border border-dark-outline px-4 py-2 font-label text-label-md text-dark-on-surface hover:bg-navy-700">
            Voltar para editar
          </Link>
          <Button type="button" onClick={handlePublish} disabled={publishing} className="bg-light-primary text-light-on-primary hover:bg-bridge-600">
            {publishing ? "Publicando..." : "Publicar vaga"}
          </Button>
        </div>
      </header>

      {/* Conteúdo fiel à visão pública (P03) */}
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-gutter-lg px-gutter-lg py-gutter-xl">
        <div className="flex items-center justify-between gap-2">
          <Link href={`/empresa/${params.companyId}/vagas`} className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
            <ArrowLeft className="h-4 w-4" /> Voltar para vagas
          </Link>
          <button type="button" className="inline-flex items-center gap-1.5 rounded border border-light-outline bg-light-surface px-3 py-1.5 font-label text-label-sm text-light-on-surface">
            <Share2 className="h-4 w-4" /> Compartilhar
          </button>
        </div>

        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
          <div className="flex flex-wrap items-start justify-between gap-gutter-md">
            <div className="flex flex-col gap-1.5">
              <h1 className="font-headline text-headline-lg text-navy-900">{job.title}</h1>
              <p className="font-body text-body-lg text-light-on-surface-variant">
                {seniorityLabel(job.seniority)} · {workModelLabel(job.workModel)} · {contractTypeLabel(job.contractType)}
              </p>
              {job.salaryVisible && (job.salaryMinCents || job.salaryMaxCents) && (
                <p className="mt-1 font-headline text-headline-sm tabular-nums text-bridge-700">
                  {formatSalaryCents(job.salaryMinCents)} – {formatSalaryCents(job.salaryMaxCents)} / mês
                </p>
              )}
            </div>
            <div className="flex items-center gap-gutter-sm">
              <button type="button" className="inline-flex items-center gap-1.5 rounded border border-light-outline bg-light-surface px-4 py-2.5 font-label text-label-lg text-light-on-surface">
                <Bookmark className="h-4 w-4" /> Salvar
              </button>
              <button type="button" className="inline-flex items-center gap-2 rounded bg-light-primary px-6 py-2.5 font-label text-label-lg text-light-on-primary">
                Candidatar-se
              </button>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
          <div>
            <h2 className="mb-2 font-headline text-headline-sm text-navy-900">Sobre a vaga</h2>
            <p className="max-w-prose whitespace-pre-line font-body text-body-lg text-light-on-surface-variant">{job.description}</p>
          </div>
          {job.responsibilities && (
            <div>
              <h2 className="mb-2 font-headline text-headline-sm text-navy-900">Responsabilidades</h2>
              <p className="max-w-prose whitespace-pre-line font-body text-body-md text-light-on-surface-variant">{job.responsibilities}</p>
            </div>
          )}
          {job.requirements && (
            <div>
              <h2 className="mb-2 font-headline text-headline-sm text-navy-900">Requisitos</h2>
              <p className="max-w-prose whitespace-pre-line font-body text-body-md text-light-on-surface-variant">{job.requirements}</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}