"use client";

import * as React from "react";
import { Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { listInterviews, type InterviewItem } from "@/lib/candidate-api";

function dateParts(iso: string) {
  const d = new Date(iso);
  const month = d.toLocaleString("pt-BR", { month: "short" }).toUpperCase().replace(".", "");
  return { month, day: String(d.getDate()).padStart(2, "0"), time: d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) };
}

function statusBadge(status: string) {
  switch (status) {
    case "scheduled": return { label: "Confirmada", className: "bg-success-bg text-light-on-surface" };
    case "completed": return { label: "Concluída", className: "bg-success-bg text-light-on-surface" };
    case "canceled": return { label: "Cancelada", className: "bg-danger-bg text-light-on-surface" };
    case "no_show": return { label: "Não compareceu", className: "bg-warning-bg text-light-on-surface" };
    default: return { label: status, className: "bg-light-surface-container text-light-on-surface-variant" };
  }
}

export default function EntrevistasPage() {
  const [items, setItems] = React.useState<InterviewItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [referenceNow, setReferenceNow] = React.useState<number | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await listInterviews();
        if (!cancelled) setItems(list);
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) {
          setReferenceNow(Date.now());
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const now = referenceNow ?? 0;
  const upcoming = items.filter((i) => new Date(i.scheduledAt).getTime() >= now && i.status !== "canceled");
  const past = items.filter((i) => new Date(i.scheduledAt).getTime() < now || i.status === "completed" || i.status === "canceled");

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center justify-between">
        <h2 className="font-headline text-headline-md text-navy-900">Entrevistas</h2>
        <span className="font-body text-body-sm text-light-on-surface-variant">Fuso horário: America/Sao_Paulo</span>
      </div>

      {loading && <p className="font-body text-body-sm text-light-on-surface-variant">Carregando entrevistas...</p>}

      {!loading && (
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
              return (
                <article key={it.id} className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
                  <div className="flex items-start gap-4">
                    <div className="flex shrink-0 flex-col items-center rounded bg-light-primary-container px-3.5 py-2 text-light-on-primary-container">
                      <span className="font-label text-label-sm">{month}</span>
                      <span className="font-headline text-headline-md tabular-nums">{day}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-title text-title-lg text-navy-900">{it.title} — {it.jobTitle}</h4>
                        <span className={`shrink-0 rounded-full px-2.5 py-0.5 font-label text-label-sm ${badge.className}`}>{badge.label}</span>
                      </div>
                      <p className="font-body text-body-md tabular-nums text-light-on-surface-variant">
                        {it.companyName} · {new Date(it.scheduledAt).toLocaleDateString("pt-BR")} às {time} ({it.durationMin} min) · {it.modality === "remote" ? "Google Meet" : it.modality}
                      </p>
                      {it.interviewers.length > 0 && (
                        <p className="font-body text-body-sm text-light-on-surface-variant">Com {it.interviewers.join(" e ")}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {it.status === "scheduled" && (
                      <>
                        <Button type="button" variant="outline" size="sm">Reagendar</Button>
                        {it.meetingUrl && (
                          <a href={it.meetingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded bg-light-primary px-4 py-2 font-label text-label-lg text-light-on-primary hover:bg-bridge-600">
                            <Video className="h-4 w-4" /> Entrar na sala
                          </a>
                        )}
                      </>
                    )}
                    {it.status === "pending" && (
                      <>
                        <Button type="button" variant="outline" size="sm">Sugerir outro horário</Button>
                        <Button type="button" size="sm">Confirmar presença</Button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </section>

          <section className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <h3 className="font-headline text-headline-sm text-navy-900">Realizadas</h3>
            {past.length === 0 ? (
              <p className="font-body text-body-sm text-light-on-surface-variant">Nenhuma entrevista realizada ainda.</p>
            ) : (
              <div className="divide-y divide-light-outline-variant">
                {past.map((it) => (
                  <div key={it.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-title text-title-md text-light-on-surface">{it.title} — {it.jobTitle}</p>
                      <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                        {it.companyName} · Realizada em {new Date(it.scheduledAt).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-success-bg px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">Concluída</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}