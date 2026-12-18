"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getApplication,
  type ApplicationDetail,
} from "@/lib/candidate-api";

export default function CandidaturaDetalhePage() {
  const params = useParams<{ id: string }>();
  const [app, setApp] = React.useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [withdrawing, setWithdrawing] = React.useState(false);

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

  async function handleWithdraw() {
    if (!confirm("Tem certeza que deseja desistir desta candidatura?")) return;
    setWithdrawing(true);
    try {
      await fetch(`/api/v1/applications/${params.id}/withdraw`, { method: "POST", credentials: "include" });
      toast.success("Candidatura retirada.");
    } catch {
      toast.error("Não foi possível desistir.");
    } finally {
      setWithdrawing(false);
    }
  }

  if (loading || !app) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  const nextStep = app.timeline[0];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/app/candidaturas" className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
            <ArrowLeft className="h-4 w-4" /> Candidaturas
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h1 className="font-headline text-title-lg text-navy-900">
            {app.jobTitle} · {app.companyName}
          </h1>
        </div>
        <Button type="button" variant="outline" onClick={handleWithdraw} disabled={withdrawing} className="border-danger text-danger hover:bg-danger-bg">
          {withdrawing ? "Desistindo..." : "Desistir da vaga"}
        </Button>
      </div>

      {nextStep && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-bridge-500 bg-light-primary-container p-gutter-lg">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-primary-container">Próximo passo</span>
            <h2 className="font-headline text-headline-sm text-navy-900">{nextStep.type}</h2>
            {nextStep.note && <p className="font-body text-body-md text-light-on-primary-container">{nextStep.note}</p>}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
        <h2 className="font-headline text-headline-sm text-navy-900">Linha do tempo do processo seletivo</h2>
        {app.timeline.length === 0 ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Sem eventos ainda.</p>
        ) : (
          <ol className="flex flex-col gap-4 border-l-2 border-bridge-500 pl-5">
            {app.timeline.map((ev, i) => (
              <li key={i}>
                <p className="font-title text-title-md text-navy-900">{ev.type}</p>
                <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                  {new Date(ev.at).toLocaleString("pt-BR")}
                  {ev.actor ? ` · ${ev.actor}` : ""}
                </p>
                {ev.note && <p className="font-body text-body-sm text-light-on-surface-variant">{ev.note}</p>}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}