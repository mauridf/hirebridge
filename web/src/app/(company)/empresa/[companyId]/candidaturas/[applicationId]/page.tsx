"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Calendar, Download, X } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  getApplication,
  addApplicationNote,
  moveApplicationStage,
  rejectApplication,
  hireApplication,
  getJobPipeline,
  matchScoreColor,
  applicationStatusLabel,
  type ApplicationDetail,
  type JobPipeline,
} from "@/lib/company-api";
import { getProfile, type CandidateProfile } from "@/lib/candidate-api";

export default function CandidaturaDetalhePage() {
  const params = useParams<{ companyId: string; applicationId: string }>();
  const [app, setApp] = React.useState<ApplicationDetail | null>(null);
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [pipeline, setPipeline] = React.useState<JobPipeline | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [note, setNote] = React.useState("");
  const [savingNote, setSavingNote] = React.useState(false);
  const [acting, setActing] = React.useState(false);

  const refresh = React.useCallback(async () => {
    try {
      const a = await getApplication(params.applicationId);
      setApp(a);
      const p = await getProfile().catch(() => null);
      setProfile(p);
      const pl = await getJobPipeline(a.jobId).catch(() => null);
      setPipeline(pl);
    } catch {
      toast.error("Não foi possível carregar a candidatura.");
    }
  }, [params.applicationId]);

  React.useEffect(() => {
    let active = true;

    async function fetchApplication() {
      try {
        const a = await getApplication(params.applicationId);
        if (active) setApp(a);
        const p = await getProfile().catch(() => null);
        if (active) setProfile(p);
        const pl = await getJobPipeline(a.jobId).catch(() => null);
        if (active) setPipeline(pl);
      } catch {
        if (active) toast.error("Não foi possível carregar a candidatura.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchApplication();
    return () => { active = false; };
  }, [params.applicationId]);

  async function handleAddNote() {
    if (!note.trim()) return;
    setSavingNote(true);
    try {
      await addApplicationNote(params.applicationId, note.trim());
      setNote("");
      await refresh();
      toast.success("Nota salva.");
    } catch {
      toast.error("Não foi possível salvar a nota.");
    } finally {
      setSavingNote(false);
    }
  }

  async function handleReject() {
    if (!confirm("Reprovar esta candidatura?")) return;
    setActing(true);
    try {
      await rejectApplication(params.applicationId, "Não atende aos requisitos da vaga.", "requirements");
      await refresh();
      toast.success("Candidatura reprovada.");
    } catch {
      toast.error("Não foi possível reprovar.");
    } finally {
      setActing(false);
    }
  }

  async function handleHire() {
    if (!confirm("Marcar este candidato como contratado?")) return;
    setActing(true);
    try {
      await hireApplication(params.applicationId);
      await refresh();
      toast.success("Candidato contratado.");
    } catch {
      toast.error("Não foi possível contratar.");
    } finally {
      setActing(false);
    }
  }

  async function handleMoveNext() {
    if (!app || !pipeline) return;
    const currentIndex = pipeline.stages.findIndex((s) => s.stageId === app.stageId);
    const next = pipeline.stages[currentIndex + 1];
    if (!next) { toast.info("Já está na última etapa."); return; }
    setActing(true);
    try {
      await moveApplicationStage(params.applicationId, next.stageId);
      await refresh();
      toast.success(`Movido para ${next.name}.`);
    } catch {
      toast.error("Não foi possível mover.");
    } finally {
      setActing(false);
    }
  }

  if (loading || !app) {
    return <p className="p-gutter-xl font-body text-body-sm text-light-on-surface-variant">Carregando candidatura...</p>;
  }

  const candidateName = profile?.headline ? "Candidato" : "Candidato";
  const stage = pipeline?.stages.find((s) => s.stageId === app.stageId);
  const currentStage = stage?.name ?? applicationStatusLabel(app.status);

  return (
    <CompanyLayout title="Perfil do candidato">
      <div className="flex flex-col gap-gutter-lg">
        {/* Topbar contextual */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <Link href={`/empresa/${params.companyId}/vagas/${app.jobId}/pipeline`} className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
              <ArrowLeft className="h-4 w-4" /> Pipeline
            </Link>
            <span className="text-light-on-surface-variant">/</span>
            <h2 className="font-headline text-title-lg text-navy-900">Candidato</h2>
            <span className="rounded-full bg-light-primary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-primary-container">
              Etapa: {currentStage}
            </span>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <Button type="button" variant="outline" onClick={handleReject} disabled={acting} className="border-danger text-danger hover:bg-danger-bg">
              <X className="h-4 w-4" /> Reprovar
            </Button>
            <Button type="button" variant="outline" onClick={handleHire} disabled={acting}>
              <Calendar className="h-4 w-4" /> Agendar entrevista
            </Button>
            <Button type="button" onClick={handleMoveNext} disabled={acting}>
              Avançar <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
          {/* Coluna esquerda */}
          <div className="flex flex-col gap-gutter-lg lg:col-span-8">
            {/* Cabeçalho do candidato */}
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-light-primary-container font-headline text-headline-sm text-light-on-primary-container">
                  {candidateName.split(" ").slice(0, 2).map((p) => p[0]?.toUpperCase()).join("")}
                </div>
                <div>
                  <h3 className="font-headline text-headline-md text-navy-900">{candidateName}</h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {profile?.headline ?? "Headline não informada"}
                    {profile?.city && profile?.state ? ` · ${profile.city}, ${profile.state}` : ""}
                  </p>
                </div>
              </div>
              {app.matchScore !== undefined && (
                <span className={`rounded-full px-3 py-1 font-label text-label-md tabular-nums ${matchScoreColor(app.matchScore)}`}>
                  {app.matchScore}% compatível
                </span>
              )}
            </section>

            {/* Match explicável */}
            {app.matchBreakdownJson && (
              <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
                <h3 className="font-headline text-headline-sm text-navy-900">Análise de compatibilidade</h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">Breakdown do match</p>
                <pre className="max-h-48 overflow-auto rounded bg-light-surface-container p-3 font-mono text-mono-md text-light-on-surface-variant">
                  {app.matchBreakdownJson}
                </pre>
              </section>
            )}

            {/* Currículo */}
            <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
                <h3 className="font-headline text-headline-sm text-navy-900">Currículo anexado</h3>
                <button type="button" className="inline-flex items-center gap-1.5 font-label text-label-md text-bridge-700 hover:underline">
                  <Download className="h-4 w-4" /> Baixar PDF
                </button>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                O currículo do candidato está disponível para visualização e download.
              </p>
            </section>
          </div>

          {/* Coluna direita */}
          <div className="flex flex-col gap-gutter-lg lg:col-span-4">
            {/* Notas internas */}
            <section className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <h3 className="font-headline text-headline-sm text-navy-900">Notas internas</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">Visível apenas para a equipe da empresa.</p>
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Adicionar observação sobre a entrevista ou triagem..." />
              <Button type="button" variant="outline" size="sm" onClick={handleAddNote} disabled={savingNote} className="self-end">
                {savingNote ? "Salvando..." : "Salvar nota"}
              </Button>
              {app.notes.length > 0 && (
                <div className="flex flex-col gap-2 border-t border-light-outline-variant pt-3">
                  {app.notes.map((n) => (
                    <div key={n.id} className="rounded bg-light-surface-container-low p-2.5">
                      <p className="font-body text-body-sm text-light-on-surface">{n.body}</p>
                      <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">{new Date(n.createdAt).toLocaleString("pt-BR")}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Timeline */}
            <section className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <h3 className="font-headline text-headline-sm text-navy-900">Linha do tempo</h3>
              <ol className="flex flex-col gap-3 border-l-2 border-light-outline-variant pl-4">
                {app.events.map((ev, i) => (
                  <li key={i}>
                    <p className="font-label text-label-md text-light-on-surface">{ev.type}</p>
                    <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                      {new Date(ev.createdAt).toLocaleString("pt-BR")}{ev.actorId ? ` · ${ev.actorId}` : ""}
                    </p>
                    {ev.note && <p className="font-body text-body-sm text-light-on-surface-variant">{ev.note}</p>}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </div>
    </CompanyLayout>
  );
}