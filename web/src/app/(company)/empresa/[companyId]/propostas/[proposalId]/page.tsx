"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Ban, ExternalLink, Send } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Button } from "@/components/ui/button";
import {
  getOffer,
  sendOffer,
  cancelOffer,
  formatSalaryCents,
  offerStatusLabel,
  offerStatusColor,
  contractTypeLabel,
  formatDateTimeBR,
  formatDateBR,
  type OfferDetail,
} from "@/lib/company-api";

export default function PropostaDetalhePage() {
  const params = useParams<{ companyId: string; proposalId: string }>();
  const router = useRouter();
  const [offer, setOffer] = React.useState<OfferDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);
  const [acting, setActing] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const o = await getOffer(params.proposalId);
      setOffer(o);
      setNotFound(false);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [params.proposalId]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const o = await getOffer(params.proposalId);
        if (!active) return;
        setOffer(o);
        setNotFound(false);
      } catch {
        if (active) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.proposalId]);

  async function handleSend() {
    if (!offer) return;
    if (!window.confirm("Enviar esta proposta ao candidato?")) return;
    setActing(true);
    try {
      await sendOffer(offer.id);
      toast.success("Proposta enviada ao candidato.");
      await load();
    } catch {
      toast.error("Não foi possível enviar a proposta.");
    } finally {
      setActing(false);
    }
  }

  async function handleCancel() {
    if (!offer) return;
    if (!window.confirm("Cancelar esta proposta?")) return;
    setActing(true);
    try {
      await cancelOffer(offer.id);
      toast.success("Proposta cancelada.");
      await load();
    } catch {
      toast.error("Não foi possível cancelar a proposta.");
    } finally {
      setActing(false);
    }
  }

  let benefits: string[] = [];
  if (offer?.benefitsJson) {
    try {
      const parsed = JSON.parse(offer.benefitsJson);
      if (Array.isArray(parsed)) benefits = parsed.filter((b): b is string => typeof b === "string");
    } catch {
      benefits = [];
    }
  }

  return (
    <CompanyLayout title="Detalhe da proposta">
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/empresa/${params.companyId}/propostas`}
            className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
          >
            <ArrowLeft className="h-4 w-4" /> Propostas
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h2 className="font-headline text-title-lg text-navy-900">
            {offer?.title ?? "Proposta"}
          </h2>
        </div>

        {loading ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando proposta...</p>
        ) : notFound || !offer ? (
          <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Proposta não encontrada.
            </p>
            <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => router.push(`/empresa/${params.companyId}/propostas`)}>
              Voltar para propostas
            </Button>
          </section>
        ) : (
          <>
            <section className="flex flex-wrap items-start justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <div className="flex flex-col gap-1.5">
                <h3 className="font-headline text-headline-md text-navy-900">{offer.title}</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {contractTypeLabel(offer.contractType)} ·{" "}
                  <strong className="tabular-nums text-navy-900">{formatSalaryCents(offer.salaryCents)}/mês</strong>
                </p>
                <span className={`inline-flex w-fit rounded px-2.5 py-0.5 font-label text-label-sm ${offerStatusColor(offer.status)}`}>
                  {offerStatusLabel(offer.status)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/empresa/${params.companyId}/candidaturas/${offer.applicationId}`}
                  className="inline-flex items-center gap-1.5 rounded border border-light-outline bg-light-surface px-3.5 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
                >
                  <ExternalLink className="h-4 w-4" /> Ver candidatura
                </Link>
                {offer.status === "draft" && (
                  <Button type="button" onClick={handleSend} disabled={acting}>
                    <Send className="h-4 w-4" /> {acting ? "Enviando..." : "Enviar proposta"}
                  </Button>
                )}
                {(offer.status === "draft" || offer.status === "sent") && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancel}
                    disabled={acting}
                    className="border-danger text-danger hover:bg-danger-bg"
                  >
                    <Ban className="h-4 w-4" /> Cancelar proposta
                  </Button>
                )}
              </div>
            </section>

            <section className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
              <div className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-7">
                <h3 className="font-headline text-headline-sm text-navy-900">Condições da proposta</h3>
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant">Remuneração mensal</dt>
                    <dd className="font-title text-title-md tabular-nums text-navy-900">{formatSalaryCents(offer.salaryCents)}</dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant">Regime</dt>
                    <dd className="font-title text-title-md text-navy-900">{contractTypeLabel(offer.contractType)}</dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant">Início previsto</dt>
                    <dd className="font-body text-body-md text-light-on-surface">
                      {offer.startDate ? formatDateBR(offer.startDate) : "A combinar"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant">Validade</dt>
                    <dd className="font-body text-body-md tabular-nums text-light-on-surface">{formatDateTimeBR(offer.expiresAt)}</dd>
                  </div>
                </dl>
                <div className="border-t border-light-outline-variant pt-3">
                  <h4 className="font-label text-label-md text-navy-900">Benefícios e observações</h4>
                  {benefits.length > 0 ? (
                    <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 font-body text-body-md text-light-on-surface-variant">
                      {benefits.map((b, i) => <li key={i}>{b}</li>)}
                    </ul>
                  ) : (
                    <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">Nenhum benefício informado.</p>
                  )}
                </div>
              </div>

              <aside className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-5">
                <h3 className="font-headline text-headline-sm text-navy-900">Histórico</h3>
                <dl className="flex flex-col gap-2 font-body text-body-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-light-on-surface-variant">Enviada em</dt>
                    <dd className="text-light-on-surface">{offer.sentAt ? formatDateTimeBR(offer.sentAt) : "Não enviada"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-light-on-surface-variant">Resposta do candidato</dt>
                    <dd className="text-light-on-surface">
                      {offer.respondedAt ? formatDateTimeBR(offer.respondedAt) : "Aguardando"}
                    </dd>
                  </div>
                </dl>
              </aside>
            </section>
          </>
        )}
      </div>
    </CompanyLayout>
  );
}
