"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Calendar, CheckCircle2, Download, X } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  downloadApplicationResume,
  getApplication,
  addApplicationNote,
  moveApplicationStage,
  rejectApplication,
  hireApplication,
  scheduleInterview,
  getJobPipeline,
  listCompanyMembers,
  matchScoreColor,
  applicationStatusLabel,
  applicationEventLabel,
  parseMatchBreakdown,
  initialsFromName,
  formatDateTimeBR,
  type ApplicationDetail,
  type JobPipeline,
  type CompanyMember,
} from "@/lib/company-api";

interface InterviewFormState {
  title: string;
  kind: string;
  scheduledAt: string;
  durationMin: string;
  modality: string;
  location: string;
  meetingUrl: string;
  interviewerIds: string[];
}

const INTERVIEW_KINDS = [
  { value: "screening", label: "Triagem" },
  { value: "hr", label: "Entrevista com RH" },
  { value: "technical", label: "Entrevista técnica" },
  { value: "panel", label: "Painel" },
  { value: "final", label: "Entrevista final" },
];

const INTERVIEW_MODALITIES = [
  { value: "remote", label: "Videochamada" },
  { value: "phone", label: "Telefone" },
  { value: "onsite", label: "Presencial" },
];

const EMPTY_FORM: InterviewFormState = {
  title: "Entrevista técnica",
  kind: "technical",
  scheduledAt: "",
  durationMin: "60",
  modality: "remote",
  location: "",
  meetingUrl: "",
  interviewerIds: [],
};

function statusBadgeClass(status: string): string {
  switch (status) {
    case "hired":
      return "bg-success-bg text-light-on-surface";
    case "rejected":
      return "bg-danger-bg text-light-on-surface";
    case "withdrawn":
      return "bg-light-surface-container text-light-on-surface-variant";
    default:
      return "bg-light-primary-container text-light-on-primary-container";
  }
}

export default function CandidaturaDetalhePage() {
  const params = useParams<{ companyId: string; applicationId: string }>();
  const [app, setApp] = React.useState<ApplicationDetail | null>(null);
  const [pipeline, setPipeline] = React.useState<JobPipeline | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [note, setNote] = React.useState("");
  const [savingNote, setSavingNote] = React.useState(false);
  const [acting, setActing] = React.useState(false);

  // Agendamento de entrevista
  const [showSchedule, setShowSchedule] = React.useState(false);
  const [form, setForm] = React.useState<InterviewFormState>(EMPTY_FORM);
  const [scheduling, setScheduling] = React.useState(false);
  const [members, setMembers] = React.useState<CompanyMember[]>([]);
  const [downloadingResume, setDownloadingResume] = React.useState(false);

  const refresh = React.useCallback(async () => {
    const a = await getApplication(params.applicationId);
    setApp(a);
    const pl = await getJobPipeline(a.jobId).catch(() => null);
    setPipeline(pl);
  }, [params.applicationId]);

  React.useEffect(() => {
    let active = true;

    (async () => {
      try {
        const a = await getApplication(params.applicationId);
        if (!active) return;
        setApp(a);
        setLoadError(false);
        const pl = await getJobPipeline(a.jobId).catch(() => null);
        if (active) setPipeline(pl);
      } catch {
        if (active) {
          setLoadError(true);
          toast.error("Não foi possível carregar a candidatura.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [params.applicationId]);

  async function openSchedule() {
    setShowSchedule(true);
    if (!app) return;
    const stageName = pipeline?.stages.find((s) => s.stageId === app.stageId)?.name;
    setForm({
      ...EMPTY_FORM,
      title: stageName ? `Entrevista — ${stageName}` : "Entrevista",
    });
    if (members.length === 0) {
      try {
        const list = await listCompanyMembers(params.companyId);
        setMembers(list);
      } catch {
        // seleção de entrevistadores é opcional
      }
    }
  }

  function toggleInterviewer(userId: string) {
    setForm((prev) => ({
      ...prev,
      interviewerIds: prev.interviewerIds.includes(userId)
        ? prev.interviewerIds.filter((id) => id !== userId)
        : [...prev.interviewerIds, userId],
    }));
  }

  async function handleSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!form.scheduledAt) {
      toast.error("Informe a data e o horário da entrevista.");
      return;
    }
    const scheduledDate = new Date(form.scheduledAt);
    if (Number.isNaN(scheduledDate.getTime())) {
      toast.error("Data/horário inválidos.");
      return;
    }
    if (scheduledDate.getTime() <= Date.now()) {
      toast.error("A entrevista deve ser agendada para o futuro.");
      return;
    }
    const duration = Number(form.durationMin);
    if (!Number.isFinite(duration) || duration < 15 || duration > 480) {
      toast.error("A duração deve estar entre 15 e 480 minutos.");
      return;
    }
    setScheduling(true);
    try {
      await scheduleInterview(params.applicationId, {
        title: form.title.trim(),
        kind: form.kind,
        scheduledAt: scheduledDate.toISOString(),
        durationMin: duration,
        modality: form.modality,
        location: form.modality === "onsite" && form.location.trim() ? form.location.trim() : undefined,
        meetingUrl: form.modality === "remote" && form.meetingUrl.trim() ? form.meetingUrl.trim() : undefined,
        interviewerIds: form.interviewerIds.length > 0 ? form.interviewerIds : undefined,
      });
      toast.success("Entrevista agendada.");
      setShowSchedule(false);
      setForm(EMPTY_FORM);
      await refresh();
    } catch {
      toast.error("Não foi possível agendar a entrevista.");
    } finally {
      setScheduling(false);
    }
  }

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
    if (!window.confirm("Reprovar esta candidatura?")) return;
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
    if (!window.confirm("Marcar este candidato como contratado?")) return;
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
    if (currentIndex < 0 || !next) {
      toast.info("Já está na última etapa.");
      return;
    }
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

  if (loading) {
    return (
      <CompanyLayout title="Perfil do candidato">
        <p className="p-gutter-xl font-body text-body-sm text-light-on-surface-variant">Carregando candidatura...</p>
      </CompanyLayout>
    );
  }

  if (loadError || !app) {
    return (
      <CompanyLayout title="Perfil do candidato">
        <div className="flex flex-col gap-3">
          <p className="font-body text-body-md text-light-on-surface-variant">
            Não foi possível carregar esta candidatura.
          </p>
          <Link
            href={`/empresa/${params.companyId}/vagas`}
            className="inline-flex w-fit items-center gap-1 font-label text-label-md text-bridge-700 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar para vagas
          </Link>
        </div>
      </CompanyLayout>
    );
  }

  const pipelineCard = pipeline?.stages
    .flatMap((s) => s.cards)
    .find((c) => c.applicationId === app.id);
  const candidateName =
    app.candidateName?.trim() || pipelineCard?.candidateName?.trim() || "Candidato(a)";
  const candidateHeadline =
    app.candidateHeadline?.trim() ||
    pipelineCard?.candidateHeadline?.trim() ||
    "Perfil do candidato";
  const candidateLocation =
    app.candidateCity && app.candidateState
      ? `${app.candidateCity}, ${app.candidateState}`
      : app.candidateCity ?? app.candidateState ?? "";
  const stage = pipeline?.stages.find((s) => s.stageId === app.stageId);
  const currentStage = stage?.name ?? applicationStatusLabel(app.status);
  const breakdown = parseMatchBreakdown(app.matchBreakdownJson);
  const isClosed = app.status === "rejected" || app.status === "withdrawn" || app.status === "hired";
  const canDownloadResume = Boolean(app.resumeId);

  async function handleDownloadResume() {
    if (!app || !app.resumeId) return;
    setDownloadingResume(true);
    try {
      const blob = await downloadApplicationResume(app.id, "pdf");
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `curriculo-${initialsFromName(candidateName).toLowerCase() || "candidato"}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error("Não foi possível baixar o currículo.");
    } finally {
      setDownloadingResume(false);
    }
  }

  return (
    <CompanyLayout title="Perfil do candidato">
      <div className="flex flex-col gap-gutter-lg">
        {/* Topbar contextual */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/empresa/${params.companyId}/vagas/${app.jobId}/pipeline`}
              className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
            >
              <ArrowLeft className="h-4 w-4" /> Pipeline
            </Link>
            <span className="text-light-on-surface-variant">/</span>
            <h2 className="font-headline text-title-lg text-navy-900">Candidato</h2>
            <span className="rounded-full bg-light-primary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-primary-container">
              Etapa: {currentStage}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${statusBadgeClass(app.status)}`}
            >
              {applicationStatusLabel(app.status)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            {!isClosed && (
              <Button
                type="button"
                variant="outline"
                onClick={handleReject}
                disabled={acting}
                className="border-danger text-danger hover:bg-danger-bg"
              >
                <X className="h-4 w-4" /> Reprovar
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={openSchedule}
              disabled={acting || scheduling}
            >
              <Calendar className="h-4 w-4" /> Agendar entrevista
            </Button>
            <Button type="button" onClick={handleMoveNext} disabled={acting || isClosed}>
              Avançar <ArrowRight className="h-4 w-4" />
            </Button>
            {!isClosed && (
              <Link
                href={`/empresa/${params.companyId}/propostas/nova?applicationId=${app.id}`}
                className="inline-flex items-center justify-center rounded border border-light-outline bg-light-surface px-3 py-1.5 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
              >
                Nova proposta
              </Link>
            )}
            {!isClosed && (
              <Button type="button" variant="outline" onClick={handleHire} disabled={acting}>
                <CheckCircle2 className="h-4 w-4" /> Contratar
              </Button>
            )}
          </div>
        </div>

        {/* Formulário de agendamento de entrevista */}
        {showSchedule && (
          <section
            aria-label="Agendar entrevista"
            className="flex flex-col gap-gutter-md rounded-md border border-bridge-500 bg-light-surface p-gutter-lg"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-headline-sm text-navy-900">Agendar entrevista</h3>
              <button
                type="button"
                onClick={() => setShowSchedule(false)}
                className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface"
              >
                Fechar
              </button>
            </div>
            <form onSubmit={handleSchedule} className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <Label htmlFor="entrevista-titulo">Título da entrevista *</Label>
                <Input
                  id="entrevista-titulo"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                  disabled={scheduling}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="entrevista-tipo">Tipo</Label>
                <select
                  id="entrevista-tipo"
                  value={form.kind}
                  onChange={(e) => setForm({ ...form, kind: e.target.value })}
                  disabled={scheduling}
                  className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none"
                >
                  {INTERVIEW_KINDS.map((k) => (
                    <option key={k.value} value={k.value}>{k.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="entrevista-modalidade">Modalidade</Label>
                <select
                  id="entrevista-modalidade"
                  value={form.modality}
                  onChange={(e) => setForm({ ...form, modality: e.target.value })}
                  disabled={scheduling}
                  className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none"
                >
                  {INTERVIEW_MODALITIES.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="entrevista-data">Data e hora *</Label>
                <Input
                  id="entrevista-data"
                  type="datetime-local"
                  value={form.scheduledAt}
                  onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
                  required
                  disabled={scheduling}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="entrevista-duracao">Duração (minutos) *</Label>
                <Input
                  id="entrevista-duracao"
                  type="number"
                  min={15}
                  max={480}
                  value={form.durationMin}
                  onChange={(e) => setForm({ ...form, durationMin: e.target.value })}
                  required
                  disabled={scheduling}
                />
              </div>
              {form.modality === "onsite" ? (
                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <Label htmlFor="entrevista-local">Local</Label>
                  <Input
                    id="entrevista-local"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="Endereço ou sala"
                    disabled={scheduling}
                  />
                </div>
              ) : (
                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <Label htmlFor="entrevista-link">Link da videochamada (opcional)</Label>
                  <Input
                    id="entrevista-link"
                    type="url"
                    value={form.meetingUrl}
                    onChange={(e) => setForm({ ...form, meetingUrl: e.target.value })}
                    placeholder="https://meet.google.com/..."
                    disabled={scheduling}
                  />
                </div>
              )}
              {members.length > 0 && (
                <fieldset className="flex flex-col gap-2 md:col-span-2">
                  <legend className="font-label text-label-md text-light-on-surface">
                    Entrevistadores (opcional)
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {members.map((m) => (
                      <label
                        key={m.userId}
                        className="inline-flex cursor-pointer items-center gap-2 rounded border border-light-outline-variant px-2.5 py-1.5"
                      >
                        <input
                          type="checkbox"
                          checked={form.interviewerIds.includes(m.userId)}
                          onChange={() => toggleInterviewer(m.userId)}
                          disabled={scheduling}
                          className="rounded border-light-outline text-light-primary focus-visible:ring-2 focus-visible:ring-bridge-500"
                        />
                        <span className="font-body text-body-sm text-light-on-surface">{m.fullName}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <div className="flex items-center justify-end gap-2 md:col-span-2">
                <Button type="button" variant="outline" onClick={() => setShowSchedule(false)} disabled={scheduling}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={scheduling}>
                  {scheduling ? "Agendando..." : "Confirmar agendamento"}
                </Button>
              </div>
            </form>
          </section>
        )}

        <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
          {/* Coluna esquerda */}
          <div className="flex flex-col gap-gutter-lg lg:col-span-8">
            {/* Cabeçalho do candidato */}
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-light-primary-container font-headline text-headline-sm text-light-on-primary-container">
                  {initialsFromName(candidateName)}
                </div>
                <div>
                  <h3 className="font-headline text-headline-md text-navy-900">{candidateName}</h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {candidateHeadline}
                    {candidateLocation ? ` · ${candidateLocation}` : ""}
                  </p>
                  {app.jobTitle && (
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Vaga: {app.jobTitle}
                    </p>
                  )}
                </div>
              </div>
              {app.matchScore !== undefined && app.matchScore !== null && (
                <span className={`rounded-full px-3 py-1 font-label text-label-md tabular-nums ${matchScoreColor(app.matchScore)}`}>
                  {app.matchScore}% compatível
                </span>
              )}
            </section>

            {/* Match explicável */}
            {breakdown.length > 0 && (
              <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
                <div>
                  <h3 className="font-headline text-headline-sm text-navy-900">Análise de compatibilidade</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Critérios considerados no match entre o perfil e a vaga.
                  </p>
                </div>
                <ul className="flex flex-col gap-3">
                  {breakdown.map((item, idx) => (
                    <li key={`${item.label}-${idx}`} className="flex flex-col gap-1 rounded border border-light-outline-variant p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-md text-navy-900">{item.label}</span>
                        {typeof item.score === "number" && (
                          <span className="font-label text-label-md tabular-nums text-navy-900">
                            {item.score}%
                          </span>
                        )}
                      </div>
                      {typeof item.score === "number" && (
                        <div className="h-2 w-full overflow-hidden rounded-full bg-light-surface-container">
                          <div
                            className="h-2 rounded-full bg-bridge-500"
                            style={{ width: `${Math.max(0, Math.min(100, item.score))}%` }}
                          />
                        </div>
                      )}
                      {item.detail && (
                        <p className="font-body text-body-sm text-light-on-surface-variant">{item.detail}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {app.matchBreakdownJson && breakdown.length === 0 && (
              <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
                <h3 className="font-headline text-headline-sm text-navy-900">Análise de compatibilidade</h3>
                <p className="mt-1 font-body text-body-sm whitespace-pre-line text-light-on-surface-variant">
                  {app.matchBreakdownJson}
                </p>
              </section>
            )}

            {/* Currículo */}
            <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
                <h3 className="font-headline text-headline-sm text-navy-900">Currículo anexado</h3>
                {canDownloadResume ? (
                  <button
                    type="button"
                    onClick={handleDownloadResume}
                    disabled={downloadingResume}
                    className="inline-flex items-center gap-1.5 font-label text-label-md text-bridge-700 hover:underline disabled:opacity-60"
                  >
                    <Download className="h-4 w-4" /> {downloadingResume ? "Gerando..." : "Baixar PDF"}
                  </button>
                ) : (
                  <span
                    className="inline-flex cursor-not-allowed items-center gap-1.5 font-label text-label-md text-light-on-surface-variant opacity-60"
                    title="Currículo não disponível para download."
                  >
                    <Download className="h-4 w-4" /> Baixar PDF
                  </span>
                )}
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {canDownloadResume
                  ? "O currículo do candidato está disponível para visualização e download."
                  : "Nenhum currículo anexado a esta candidatura."}
              </p>
            </section>
          </div>

          {/* Coluna direita */}
          <div className="flex flex-col gap-gutter-lg lg:col-span-4">
            {/* Notas internas */}
            <section className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <h3 className="font-headline text-headline-sm text-navy-900">Notas internas</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">Visível apenas para a equipe da empresa.</p>
              <Label htmlFor="nota-interna" className="sr-only">Nova nota</Label>
              <Textarea
                id="nota-interna"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Adicionar observação sobre a entrevista ou triagem..."
              />
              <Button type="button" variant="outline" size="sm" onClick={handleAddNote} disabled={savingNote} className="self-end">
                {savingNote ? "Salvando..." : "Salvar nota"}
              </Button>
              {app.notes.length > 0 && (
                <div className="flex flex-col gap-2 border-t border-light-outline-variant pt-3">
                  {app.notes.map((n) => (
                    <div key={n.id} className="rounded bg-light-surface-container-low p-2.5">
                      <p className="font-body text-body-sm text-light-on-surface">{n.body}</p>
                      <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                        {formatDateTimeBR(n.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Timeline */}
            <section className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <h3 className="font-headline text-headline-sm text-navy-900">Linha do tempo</h3>
              {app.events.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Sem eventos registrados.
                </p>
              ) : (
                <ol className="flex flex-col gap-3 border-l-2 border-light-outline-variant pl-4">
                  {app.events.map((ev, i) => (
                    <li key={i}>
                      <p className="font-label text-label-md text-light-on-surface">
                        {applicationEventLabel(ev.type)}
                      </p>
                      {(ev.fromStatus || ev.toStatus) && (
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {ev.fromStatus ? applicationStatusLabel(ev.fromStatus) : "—"} →{" "}
                          {ev.toStatus ? applicationStatusLabel(ev.toStatus) : "—"}
                        </p>
                      )}
                      <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                        {formatDateTimeBR(ev.createdAt)}
                      </p>
                      {ev.note && (
                        <p className="font-body text-body-sm text-light-on-surface-variant">{ev.note}</p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </div>
      </div>
    </CompanyLayout>
  );
}
