"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import {
  getApplication,
  statusLabel,
  statusColor,
  type ApplicationDetail,
} from "@/lib/candidate-api";

export default function CandidaturaDetalhePage() {
  const params = useParams<{ id: string }>();
  const [app, setApp] = React.useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      try {
        const a = await getApplication(params.id);
        setApp(a);
      } catch {
        toast.error("Candidatura não encontrada.");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id]);

  if (loading || !app) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center gap-3">
        <Link href="/app/candidaturas" className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
          <ArrowLeft className="h-4 w-4" /> Candidaturas
        </Link>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div>
          <h2 className="font-headline text-headline-md text-navy-900">{app.jobTitle}</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {app.companyName} · Enviada em {new Date(app.appliedAt).toLocaleDateString("pt-BR")}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 font-label text-label-sm ${statusColor(app.status)}`}>
          {statusLabel(app.status)}
        </span>
      </section>

      <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <h3 className="mb-3 font-headline text-headline-sm text-navy-900">Linha do tempo</h3>
        {app.timeline.length === 0 ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Sem eventos ainda.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {app.timeline.map((ev, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-bridge-500" />
                <div>
                  <p className="font-label text-label-md text-navy-900">{ev.type}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {new Date(ev.at).toLocaleString("pt-BR")}
                    {ev.actor ? ` · ${ev.actor}` : ""}
                  </p>
                  {ev.note && <p className="font-body text-body-sm text-light-on-surface-variant">{ev.note}</p>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}