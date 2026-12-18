"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, MessageSquare, X } from "lucide-react";
import {
  getOffer,
  acceptOffer,
  declineOffer,
  formatSalaryCents,
  offerStatusLabel,
  offerStatusColor,
  type OfferDetail,
} from "@/lib/candidate-api";

export default function PropostaDetalhePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [offer, setOffer] = React.useState<OfferDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [acting, setActing] = React.useState<"accept" | "decline" | null>(null);

  React.useEffect(() => {
    (async () => {
      try {
        const o = await getOffer(params.id);
        setOffer(o);
      } catch {
        toast.error("Proposta não encontrada.");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id]);

  async function handleAccept() {
    if (!confirm("Tem certeza que deseja aceitar esta proposta? A empresa receberá sua confirmação.")) return;
    setActing("accept");
    try {
      await acceptOffer(params.id);
      toast.success("Proposta aceita. A empresa foi notificada.");
      router.push("/app/propostas");
    } catch {
      toast.error("Não foi possível aceitar a proposta.");
    } finally {
      setActing(null);
    }
  }

  async function handleDecline() {
    if (!confirm("Tem certeza que deseja recusar esta proposta?")) return;
    setActing("decline");
    try {
      await declineOffer(params.id);
      toast.success("Proposta recusada.");
      router.push("/app/propostas");
    } catch {
      toast.error("Não foi possível recusar a proposta.");
    } finally {
      setActing(null);
    }
  }

  if (loading || !offer) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando proposta...</p>;
  }

  const isPending = offer.status === "sent";

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex items-center gap-3">
        <Link href="/app/propostas" className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
          <ArrowLeft className="h-4 w-4" /> Propostas
        </Link>
        <span className="text-light-on-surface-variant">/</span>
        <h1 className="font-headline text-title-lg text-navy-900">Proposta — {offer.companyName}</h1>
      </div>

      <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
        <article className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-light-outline-variant pb-4">
            <div className="flex flex-col gap-1">
              <span className={`inline-flex w-fit rounded-full px-2.5 py-0.5 font-label text-label-sm ${offerStatusColor(offer.status)}`}>
                {offerStatusLabel(offer.status)}
              </span>
              <h2 className="mt-1 font-headline text-headline-md text-navy-900">{offer.jobTitle}</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">{offer.companyName}{offer.location ? ` · ${offer.location}` : ""}</p>
            </div>
            <span className="font-mono text-mono-md text-light-on-surface-variant">PROP-{offer.id.slice(0, 8).toUpperCase()}</span>
          </div>

          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="flex flex-col gap-1">
              <dt className="font-label text-label-sm text-light-on-surface-variant">Remuneração mensal</dt>
              <dd className="font-headline text-headline-sm tabular-nums text-navy-900">{formatSalaryCents(offer.salaryCents)}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="font-label text-label-sm text-light-on-surface-variant">Contratação</dt>
              <dd className="font-title text-title-md text-light-on-surface">{offer.contractType}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="font-label text-label-sm text-light-on-surface-variant">Início previsto</dt>
              <dd className="font-title text-title-md tabular-nums text-light-on-surface">{offer.startDate ? new Date(offer.startDate).toLocaleDateString("pt-BR") : "A combinar"}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="font-label text-label-sm text-light-on-surface-variant">Válida até</dt>
              <dd className="font-title text-title-md tabular-nums text-bridge-700">{new Date(offer.expiresAt).toLocaleDateString("pt-BR")}</dd>
            </div>
          </dl>

          {offer.benefits.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="font-title text-title-md text-navy-900">Benefícios inclusos</h3>
              <ul className="grid grid-cols-1 gap-2 font-body text-body-md text-light-on-surface sm:grid-cols-2">
                {offer.benefits.map((b, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-bridge-700" />
                    <span>{b.name}{b.description ? ` — ${b.description}` : ""}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {offer.message && (
            <div className="flex flex-col gap-1 rounded border border-light-outline-variant bg-light-surface-container-low p-4">
              <span className="font-label text-label-sm text-light-on-surface-variant">Mensagem da empresa</span>
              <p className="font-body text-body-md text-light-on-surface">&quot;{offer.message}&quot;</p>
            </div>
          )}
        </article>

        {isPending && (
          <aside className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-4">
            <h2 className="font-headline text-headline-sm text-navy-900">Sua decisão</h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Ao aceitar, a {offer.companyName} receberá sua confirmação e enviará as instruções de admissão.
            </p>
            <button
              type="button"
              onClick={handleAccept}
              disabled={acting !== null}
              className="inline-flex w-full items-center justify-center gap-2 rounded bg-light-primary px-4 py-2.5 font-label text-label-lg text-light-on-primary hover:bg-bridge-600 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" /> {acting === "accept" ? "Aceitando..." : "Aceitar proposta"}
            </button>
            <button type="button" className="inline-flex w-full items-center justify-center gap-2 rounded border border-light-outline px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low">
              <MessageSquare className="h-4 w-4" /> Solicitar conversa
            </button>
            <button
              type="button"
              onClick={handleDecline}
              disabled={acting !== null}
              className="inline-flex w-full items-center justify-center gap-2 rounded px-4 py-2 font-label text-label-md text-danger hover:bg-danger-bg disabled:opacity-50"
            >
              <X className="h-4 w-4" /> {acting === "decline" ? "Recusando..." : "Recusar proposta"}
            </button>
          </aside>
        )}
      </div>
    </div>
  );
}