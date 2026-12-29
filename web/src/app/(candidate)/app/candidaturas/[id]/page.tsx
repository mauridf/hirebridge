"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, CalendarClock, CheckCircle2, Handshake, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiException } from "@/lib/api";
import {
  getApplication,
  withdrawApplication,
  statusLabel,
  statusColor,
  type ApplicationDetail,
  type ApplicationTimelineEvent,
} from "@/lib/candidate-api";

const EVENT_TYPE_LABELS: Record<string, string> = {
  applied: "Candidatura enviada",
  stage_changed: "Etapa alterada",
  status_changed: "Status atualizado",
  note_added: "Atualização do processo",
  interview_scheduled: "Entrevista agendada",
  interview_rescheduled: "Entrevista reagendada",
  interview_completed: "Entrevista realizada",
  interview_canceled: "Entrevista cancelada",
  interview_cancelled: "Entrevista cancelada",
  offer_sent: "Proposta enviada",
  offer_accepted: "Proposta aceita",
  offer_declined: "Proposta recusada",
  offer_expired: "Proposta expirada",
  hired: "Contratação confirmada",
  rejected: "Candidatura não selecionada",
  withdrawn: "Candidatura retirada",
};

function humanize(value: string): string {
  const spaced = value
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : value;
}

function eventTypeLabel(type: string): string {
  return EVENT_TYPE_LABELS[type] ?? humanize(type);
}

function actorLabel(actor?: string): string | null {
  if (!actor) return null;
  const normalized = actor.toLowerCase();
  if (normalized === "candidate") return "Você";
  if (normalized === "system") return "Sistema";
  if (normalized === "recruiter" || normalized === "company" || normalized === "owner") {
    return "Equipe de recrutamento";
  }
  return actor;
}

function formatDateTime(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

interface NextStep {
  title: string;
  description?: string;
  href?: string;
  cta?: string;
  tone: "info" | "success" | "danger";
}

function computeNextStep(app: ApplicationDetail, timeline: ApplicationTimelineEvent[]): NextStep {
  const status = app.status;
  if (status === "withdrawn") {
    return { title: "Candidatura retirada", description: "Você desistiu desta candidatura.", tone: "danger" };
  }
  if (status === "rejected") {
    const latestRejected = timeline.find((e) => e.type === "rejected");
    return {
      title: "Processo encerrado",
      description: latestRejected?.note ?? "A empresa não seguiu com sua candidatura desta vez.",
      tone: "danger",
    };
  }
  if (status === "hired") {
    return {
      title: "Você foi contratado!",
      description: "A empresa confirmou sua contratação. Fique atento ao e-mail com os próximos passos.",
      tone: "success",
    };
  }

  // Eventos ordenados do mais recente para o mais antigo.
  const ordered = [...timeline].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  const latestInterview = ordered.find((e) => e.type === "interview_scheduled" || e.type === "interview_rescheduled");
  const latestOffer = ordered.find((e) => e.type === "offer_sent");
  const latestStage = ordered.find((e) => e.type === "stage_changed" || e.type === "status_changed");
  const latestApplied = ordered.find((e) => e.type === "applied");

  // Proposta enviada é o passo mais acionável.
  if (latestOffer || status === "offer") {
    return {
      title: "Proposta recebida",
      description: latestOffer
        ? `Enviada em ${formatDateTime(latestOffer.at)}. Revise os termos e responda.`
        : "Revise os termos da proposta e responda.",
      href: latestOffer?.referenceId ? `/app/propostas/${latestOffer.referenceId}` : "/app/propostas",
      cta: "Ver proposta",
      tone: "success",
    };
  }

  // Entrevista agendada: mostra a data e leva para a agenda de entrevistas.
  if (latestInterview && new Date(latestInterview.at).getTime() >= new Date(latestApplied?.at ?? 0).getTime()) {
    const when = formatDateTime(latestInterview.at);
    return {
      title: "Entrevista agendada",
      description: latestInterview.note ?? (when ? `Marcada para ${when}.` : "Confira os detalhes na área de entrevistas."),
      href: latestInterview.referenceId ? `/app/entrevistas?focus=${latestInterview.referenceId}` : "/app/entrevistas",
      cta: "Ver entrevista",
      tone: "info",
    };
  }

  if (status === "interview") {
    return {
      title: "Etapa de entrevista",
      description: "A empresa está organizando seu convite de entrevista. Acompanhe seus e-mails e a área de entrevistas.",
      href: "/app/entrevistas",
      cta: "Ver entrevistas",
      tone: "info",
    };
  }

  if (latestStage) {
    const stageText = latestStage.toStatus ? statusLabel(latestStage.toStatus) : null;
    return {
      title: stageText ? `Em ${stageText}` : "Candidatura em análise",
      description: latestStage.note ?? "A equipe de recrutamento está avaliando seu perfil.",
      tone: "info",
    };
  }

  if (status === "screening") {
    return {
      title: "Em triagem",
      description: "A equipe de recrutamento está analisando seu currículo.",
      tone: "info",
    };
  }

  return {
    title: "Aguardando triagem",
    description: latestApplied
      ? `Candidatura recebida em ${formatDateTime(latestApplied.at)}. A empresa ainda vai analisar seu perfil.`
      : "A empresa ainda vai analisar seu perfil.",
    tone: "info",
  };
}

function toneClasses(tone: NextStep["tone"]): string {
  switch (tone) {
    case "success":
      return "border-success bg-success-bg/40";
    case "danger":
      return "border-danger bg-danger-bg/30";
    default:
      return "border-bridge-500 bg-light-primary-container";
  }
}

export default function CandidaturaDetalhePage() {
  const params = useParams<{ id: string }>();
  const [app, setApp] = React.useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [withdrawing, setWithdrawing] = React.useState(false);
  const [nowMs] = React.useState(() => Date.now());

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const a = await getApplication(params.id);
      setApp(a);
    } catch {
      setLoadError("Candidatura não encontrada.");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function handleWithdraw() {
    if (!confirm("Tem certeza que deseja desistir desta candidatura?")) return;
    setWithdrawing(true);
    try {
      await withdrawApplication(params.id);
      toast.success("Candidatura retirada.");
      await load();
    } catch (err) {
      const detail = err instanceof ApiException ? err.error.detail ?? err.error.title : null;
      toast.error(detail ?? "Não foi possível desistir da candidatura.");
    } finally {
      setWithdrawing(false);
    }
  }

  if (loading && !app) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  if (loadError || !app) {
    return (
      <div className="flex flex-col gap-gutter-md rounded-md border border-danger bg-light-surface p-gutter-lg">
        <p className="font-body text-body-md text-light-on-surface">{loadError ?? "Candidatura não encontrada."}</p>
        <div className="flex items-center gap-3">
          <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
            Tentar novamente
          </Button>
          <Link href="/app/candidaturas" className="font-label text-label-md text-bridge-700 hover:underline">
            Voltar para candidaturas
          </Link>
        </div>
      </div>
    );
  }

  const timeline = (app.timeline ?? []).slice().sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  const nextStep = computeNextStep(app, timeline);
  const canWithdraw = !["withdrawn", "rejected", "hired"].includes(app.status);
  const statusIcon =
    nextStep.tone === "success" ? (
      <CheckCircle2 className="h-5 w-5 text-success" />
    ) : nextStep.tone === "danger" ? (
      <XCircle className="h-5 w-5 text-danger" />
    ) : nextStep.href?.startsWith("/app/entrevistas") ? (
      <CalendarClock className="h-5 w-5 text-bridge-700" />
    ) : (
      <Handshake className="h-5 w-5 text-bridge-700" />
    );

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/app/candidaturas"
            className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
          >
            <ArrowLeft className="h-4 w-4" /> Candidaturas
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h1 className="font-headline text-title-lg text-navy-900">
            {app.jobTitle} · {app.companyName}
          </h1>
          <span className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${statusColor(app.status)}`}>
            {statusLabel(app.status)}
          </span>
        </div>
        {canWithdraw && (
          <Button
            type="button"
            variant="outline"
            onClick={handleWithdraw}
            disabled={withdrawing}
            className="border-danger text-danger hover:bg-danger-bg"
          >
            {withdrawing ? "Desistindo..." : "Desistir da vaga"}
          </Button>
        )}
      </div>

      <section className="grid grid-cols-1 gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-label text-label-sm text-light-on-surface-variant">Empresa</p>
          <p className="font-body text-body-md text-light-on-surface">{app.companyName}</p>
        </div>
        <div>
          <p className="font-label text-label-sm text-light-on-surface-variant">Enviada em</p>
          <p className="font-body text-body-md tabular-nums text-light-on-surface">{formatDateTime(app.appliedAt)}</p>
        </div>
        <div>
          <p className="font-label text-label-sm text-light-on-surface-variant">Etapa atual</p>
          <p className="font-body text-body-md text-light-on-surface">{app.stageName ?? statusLabel(app.status)}</p>
        </div>
        <div>
          <p className="font-label text-label-sm text-light-on-surface-variant">Vaga</p>
          {app.jobSlug ? (
            <Link href={`/vagas/${app.jobSlug}`} className="font-body text-body-md text-bridge-700 hover:underline">
              Ver vaga publicada
            </Link>
          ) : (
            <p className="font-body text-body-md text-light-on-surface-variant">—</p>
          )}
        </div>
      </section>

      <section className={`flex flex-wrap items-center justify-between gap-4 rounded-md border p-gutter-lg ${toneClasses(nextStep.tone)}`}>
        <div className="flex items-start gap-3">
          <span className="mt-0.5">{statusIcon}</span>
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-primary-container">Próximo passo</span>
            <h2 className="font-headline text-headline-sm text-navy-900">{nextStep.title}</h2>
            {nextStep.description && (
              <p className="font-body text-body-md text-light-on-primary-container">{nextStep.description}</p>
            )}
          </div>
        </div>
        {nextStep.href && nextStep.cta && (
          <Link
            href={nextStep.href}
            className="rounded bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-bridge-600"
          >
            {nextStep.cta}
          </Link>
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
        <h2 className="font-headline text-headline-sm text-navy-900">Linha do tempo do processo seletivo</h2>
        {timeline.length === 0 ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Sem eventos ainda.</p>
        ) : (
          <ol className="flex flex-col gap-5 border-l-2 border-bridge-500 pl-5">
            {timeline.map((ev, i) => {
              const evDate = new Date(ev.at);
              const future = evDate.getTime() > nowMs;
              const actor = actorLabel(ev.actor);
              const isInterview = ev.type.startsWith("interview");
              return (
                <li key={`${ev.type}-${ev.at}-${i}`} className="relative">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[27px] top-1.5 h-3 w-3 rounded-full ring-4 ring-light-surface ${
                      future ? "bg-bridge-500" : "bg-navy-900"
                    }`}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-title text-title-md text-navy-900">{eventTypeLabel(ev.type)}</p>
                    {ev.toStatus && ev.toStatus !== app.status && (
                      <span className="rounded-full bg-light-surface-container px-2 py-0.5 font-label text-label-sm text-light-on-surface-variant">
                        {statusLabel(ev.toStatus)}
                      </span>
                    )}
                    {future && (
                      <span className="rounded-full bg-light-primary-container px-2 py-0.5 font-label text-label-sm text-light-on-primary-container">
                        Agendado
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                    {formatDateTime(ev.at)}
                    {actor ? ` · ${actor}` : ""}
                  </p>
                  {ev.note && <p className="mt-1 font-body text-body-md text-light-on-surface">{ev.note}</p>}
                  {isInterview && ev.referenceId && (
                    <Link
                      href={`/app/entrevistas?focus=${ev.referenceId}`}
                      className="mt-1 inline-flex items-center gap-1 font-label text-label-md text-bridge-700 hover:underline"
                    >
                      <CalendarClock className="h-3.5 w-3.5" /> Ver entrevista
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
