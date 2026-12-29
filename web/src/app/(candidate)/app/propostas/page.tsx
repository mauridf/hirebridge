"use client";

import * as React from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import {
  listOffers,
  formatSalaryCents,
  offerStatusLabel,
  offerStatusColor,
  type OfferListItem,
} from "@/lib/candidate-api";

export default function PropostasPage() {
  const [items, setItems] = React.useState<OfferListItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      try {
        const list = await listOffers();
        setItems(list);
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const pending = items.filter((o) => o.status === "sent");
  const history = items.filter((o) => o.status !== "sent");

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-1">
        <h2 className="font-headline text-headline-md text-navy-900">
          {pending.length > 0 ? `${pending.length} proposta${pending.length === 1 ? "" : "s"} aguardando sua resposta` : "Propostas recebidas"}
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Revise os termos, benefícios e data de início antes de assinar digitalmente ou enviar uma contraproposta.
        </p>
      </div>

      {loading && <p className="font-body text-body-sm text-light-on-surface-variant">Carregando propostas...</p>}

      {!loading && pending.length === 0 && (
        <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <p className="font-body text-body-md text-light-on-surface-variant">Nenhuma proposta aguardando resposta.</p>
        </section>
      )}

      {!loading && pending.map((o) => (
        <section key={o.id} className="flex flex-col gap-gutter-md rounded-md border border-bridge-500 bg-light-surface p-gutter-lg">
          <div className="flex flex-wrap items-start justify-between gap-gutter-md">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-navy-900 font-headline text-headline-sm text-dark-on-surface">
                {o.companyInitials}
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-light-primary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-primary-container">Aguardando resposta</span>
                  <span className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                    Expira em {new Date(o.expiresAt).toLocaleDateString("pt-BR")}
                  </span>
                </div>
                <h3 className="font-headline text-headline-sm text-navy-900">{o.jobTitle} · {o.companyName}</h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Enviada em {new Date(o.sentAt).toLocaleDateString("pt-BR")}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-headline text-headline-md tabular-nums text-navy-900">{formatSalaryCents(o.salaryCents)}/mês</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">{o.contractType}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-gutter-sm border-t border-light-outline-variant pt-3">
            <span className="inline-flex">
              <button
                type="button"
                disabled
                title="Disponível após a contratação"
                aria-label="Baixar PDF da proposta (disponível após a contratação)"
                className="inline-flex cursor-not-allowed items-center gap-1.5 rounded border border-light-outline bg-light-surface px-4 py-2 font-label text-label-md text-light-on-surface-variant opacity-60"
              >
                <Download className="h-4 w-4" /> Baixar PDF
              </button>
            </span>
            <Link href={`/app/propostas/${o.id}`} className="rounded bg-light-primary px-5 py-2 font-label text-label-md text-light-on-primary hover:bg-bridge-600">
              Revisar e responder
            </Link>
          </div>
        </section>
      ))}

      {!loading && history.length > 0 && (
        <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
          <div className="flex items-center justify-between border-b border-light-outline-variant px-gutter-lg py-4">
            <h3 className="font-headline text-headline-sm text-navy-900">Histórico de propostas</h3>
            <span className="font-body text-body-sm tabular-nums text-light-on-surface-variant">{history.length} registro{history.length === 1 ? "" : "s"}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container">
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Empresa e vaga</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Regime e remuneração</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Recebida em</th>
                  <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Status</th>
                  <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {history.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-4">
                      <p className="font-label text-label-md text-navy-900">{o.companyName}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">{o.jobTitle}</p>
                    </td>
                    <td className="px-4 py-4 font-body text-body-md tabular-nums text-light-on-surface">
                      {o.contractType} · {formatSalaryCents(o.salaryCents)}/mês
                    </td>
                    <td className="px-4 py-4 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                      {new Date(o.sentAt).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`rounded px-2.5 py-0.5 font-label text-label-sm ${offerStatusColor(o.status)}`}>
                        {offerStatusLabel(o.status)}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <Link href={`/app/propostas/${o.id}`} className="rounded border border-light-outline px-3 py-1.5 font-label text-label-sm text-navy-900 hover:bg-light-surface-container">
                        Ver detalhes
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}