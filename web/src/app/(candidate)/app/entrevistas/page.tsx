"use client";

import * as React from "react";
import { Info, Video } from "lucide-react";
import { listInterviews, type InterviewItem } from "@/lib/candidate-api";

const MODALITY_LABELS: Record<string, string> = {
  video: "Vídeo",
  remote: "Vídeo",
  phone: "Telefone",
  onsite: "Presencial",
};

const KIND_LABELS: Record<string, string> = {
  screening: "Triagem",
  hr: "Entrevista com RH",
  technical: "Entrevista técnica",
  panel: "Painel",
  final: "Entrevista final",
};

function modalityLabel(modality: string): string {
  const key = modality.toLowerCase();
  return MODALITY_LABELS[key] ?? (modality || "Não informado");
}

function kindLabel(kind: string): string {
  return KIND_LABELS[kind.toLowerCase()] ?? "";
}

function dateParts(iso: string) {
  const d = new Date(iso);
  const month = d.toLocaleString("pt-BR", { month: "short" }).toUpperCase().replace(".", "");
  return {
    month,
    day: String(d.getDate()).padStart(2, "0"),
    time: d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
  };
}

interface Badge {
  label: string;
  className: string;
}

function statusBadge(status: string): Badge {
  switch (status) {
    case "scheduled":
      return { label: "Agendada", className: "bg-success-bg text-light-on-surface" };
    case "pending":
      return { label: "Aguardando confirmação", className: "bg-warning-bg text-light-on-surface" };
    case "completed":
      return { label: "Concluída", className: "bg-success-bg text-light-on-surface" };
    case "canceled":
    case "cancelled":
      return { label: "Cancelada", className: "bg-danger-bg text-light-on-surface" };
    case "declined":
      return { label: "Recusada", className: "bg-danger-bg text-light-on-surface" };
    case "no_show":
      return { label: "Não compareceu", className: "bg-warning-bg text-light-on-surface" };
    case "expired":
      return { label: "Expirada", className: "bg-light-surface-container text-light-on-surface-variant" };
    default:
      return { label: status || "Sem status", className: "bg-light-surface-container text-light-on-surface-variant" };
  }
}

/** Badge para entrevistas passadas: nunca rotula tudo como "Concluída". */
function pastBadge(it: InterviewItem): Badge {
  switch (it.status) {
    case "completed":
      return { label: "Concluída", className: "bg-success-bg text-light-on-surface" };
    case "canceled":
    case "cancelled":
      return { label: "Cancelada", className: "bg-danger-bg text-light-on-surface" };
    case "declined":
      return { label: "Recusada", className: "bg-danger-bg text-light-on-surface" };
    case "no_show":
      return { label: "Não compareceu", className: "bg-warning-bg text-light-on-surface" };
    case "scheduled":
    case "pending":
      return { label: "Sem registro de realização", className: "bg-light-surface-container text-light-on-surface-variant" };
    default:
      return statusBadge(it.status);
  }
}

export default function EntrevistasPage() {
  const [items, setItems] = React.useState<InterviewItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [referenceNow, setReferenceNow] = React.useState<number | null>(null);
  const [focusId, setFocusId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listInterviews();
      setItems(list);
    } catch {
      setError("Não foi possível carregar suas entrevistas.");
      setItems([]);
    } finally {
      setReferenceNow(Date.now());
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
      if (typeof window !== "undefined") {
        const focus = new URLSearchParams(window.location.search).get("focus");
        if (focus) setFocusId(focus);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const now = referenceNow ?? 0;
  const upcoming = items
    .filter(
      (i) =>
        new Date(i.scheduledAt).getTime() >= now &&
        !["canceled", "cancelled", "declined", "completed", "no_show"].includes(i.status)
    )
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  const past = items
    .filter((i) => !upcoming.includes(i))
    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-headline text-headline-md text-navy-900">Entrevistas</h2>
        <span className="font-body text-body-sm text-light-on-surface-variant">Fuso horário: America/Sao_Paulo</span>
      </div>

      {loading && <p className="font-body text-body-sm text-light-on-surface-variant">Carregando entrevistas...</p>}

      {!loading && error && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger bg-light-surface p-gutter-lg">
          <p className="font-body text-body-md text-light-on-surface">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded border border-light-outline bg-light-surface px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
          >
            Tentar novamente
          </button>
        </section>
      )}

      {!loading && !error && (
        <>
          <section className="flex flex-col gap-4">
            <h3 className="font-headline text-headline-sm text-navy-900">Próximas ({upcoming.length})</h3>
            {upcoming.length === 0 && (
              <p className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg font-body text-body-md text-light-on-surface-variant">
                Nenhuma entrevista agendada no momento.
              </p>
            )}
            {upcoming.map((it) => {
              const { month, day, time } = dateParts(it.scheduledAt);
              const badge = statusBadge(it.status);
              const kind = kindLabel(it.kind);
              const focused = focusId === it.id;
              return (
                <article
                  key={it.id}
                  className={`flex flex-wrap items-center justify-between gap-4 rounded-md border bg-light-surface p-gutter-lg ${
                    focused ? "border-bridge-500 ring-2 ring-bridge-500/30" : "border-light-outline-variant"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex shrink-0 flex-col items-center rounded bg-light-primary-container px-3.5 py-2 text-light-on-primary-container">
                      <span className="font-label text-label-sm">{month}</span>
                      <span className="font-headline text-headline-md tabular-nums">{day}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-title text-title-lg text-navy-900">
                          {it.title} — {it.jobTitle}
                        </h4>
                        <span className={`shrink-0 rounded-full px-2.5 py-0.5 font-label text-label-sm ${badge.className}`}>
                          {badge.label}
                        </span>
                        {kind && (
                          <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">
                            {kind}
                          </span>
                        )}
                      </div>
                      <p className="font-body text-body-md tabular-nums text-light-on-surface-variant">
                        {it.companyName} · {new Date(it.scheduledAt).toLocaleDateString("pt-BR")} às {time} ({it.durationMin}{" "}
                        min) · {modalityLabel(it.modality)}
                      </p>
                      {it.interviewers.length > 0 && (
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Com {it.interviewers.join(" e ")}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {it.meetingUrl && (
                      <a
                        href={it.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded bg-light-primary px-4 py-2 font-label text-label-lg text-light-on-primary hover:bg-bridge-600"
                      >
                        <Video className="h-4 w-4" /> Entrar na sala
                      </a>
                    )}
                    <p className="flex max-w-xs items-start gap-1.5 text-right font-body text-body-sm text-light-on-surface-variant">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      Para reagendar ou confirmar presença, responda o convite enviado pela empresa por e-mail.
                    </p>
                  </div>
                </article>
              );
            })}
          </section>

          <section className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <h3 className="font-headline text-headline-sm text-navy-900">Anteriores e encerradas</h3>
            {past.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant">Nenhuma entrevista anterior ainda.</p>
            ) : (
              <div className="divide-y divide-light-outline-variant">
                {past.map((it) => {
                  const badge = pastBadge(it);
                  const pastDate = new Date(it.scheduledAt).toLocaleDateString("pt-BR");
                  const wasUpcoming = ["scheduled", "pending"].includes(it.status);
                  return (
                    <div key={it.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-title text-title-md text-light-on-surface">
                          {it.title} — {it.jobTitle}
                        </p>
                        <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                          {it.companyName} · {pastDate} · {modalityLabel(it.modality)}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-0.5 font-label text-label-sm ${badge.className}`}>
                        {wasUpcoming ? "Sem registro de realização" : badge.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
