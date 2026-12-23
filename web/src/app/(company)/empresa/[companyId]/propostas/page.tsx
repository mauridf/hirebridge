"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Input } from "@/components/ui/input";
import {
  listCompanyOffers,
  formatSalaryCents,
  offerStatusLabel,
  offerStatusColor,
  contractTypeLabel,
  type OfferItem,
} from "@/lib/company-api";

export default function PropostasEmpresaPage() {
  const params = useParams<{ companyId: string }>();
  const [items, setItems] = React.useState<OfferItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [q, setQ] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");

  React.useEffect(() => {
    (async () => {
      try {
        const list = await listCompanyOffers(params.companyId);
        setItems(list);
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [params.companyId]);

  const filtered = items.filter((o) => {
    const matchQ = !q || o.title.toLowerCase().includes(q.toLowerCase());
    const matchS = !statusFilter || o.status === statusFilter;
    return matchQ && matchS;
  });

  const sent = items.filter((o) => o.status === "sent").length;
  const accepted = items.filter((o) => o.status === "accepted").length;
  const acceptanceRate = items.length > 0 ? Math.round((accepted / items.length) * 100) : 0;

  return (
    <CompanyLayout title="Propostas">
      <div className="flex flex-col gap-gutter-lg">
        {/* KPIs */}
        <section className="grid grid-cols-1 items-stretch gap-gutter-md sm:grid-cols-2 lg:grid-cols-4">
          <article className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-5">
            <span className="font-label text-label-md text-light-on-surface-variant">Propostas enviadas</span>
            <p className="font-headline text-headline-lg tabular-nums text-navy-900">{items.length}</p>
          </article>
          <article className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-5">
            <span className="font-label text-label-md text-light-on-surface-variant">Taxa de aceite</span>
            <p className="font-headline text-headline-lg tabular-nums text-navy-900">{acceptanceRate}%</p>
          </article>
          <article className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-5">
            <span className="font-label text-label-md text-light-on-surface-variant">Aguardando resposta</span>
            <p className="font-headline text-headline-lg tabular-nums text-navy-900">{sent}</p>
          </article>
          <article className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-5">
            <span className="font-label text-label-md text-light-on-surface-variant">Aceitas</span>
            <p className="font-headline text-headline-lg tabular-nums text-navy-900">{accepted}</p>
          </article>
        </section>

        {/* Filtros */}
        <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-md">
          <div className="flex flex-1 flex-wrap items-center gap-gutter-sm">
            <div className="relative min-w-60 max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por vaga..." className="pl-10" />
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md focus:border-bridge-500 focus:outline-none">
              <option value="">Status: Todos</option>
              <option value="sent">Enviada</option>
              <option value="accepted">Aceita</option>
              <option value="draft">Rascunho</option>
              <option value="declined">Recusada</option>
            </select>
          </div>
          <Link href={`/empresa/${params.companyId}/propostas/nova`} className="inline-flex items-center gap-1.5 rounded bg-navy-900 px-4 py-2 font-label text-label-md text-dark-on-surface hover:bg-navy-700">
            <Plus className="h-4 w-4" /> Nova proposta
          </Link>
        </section>

        {/* Tabela */}
        {loading ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando propostas...</p>
        ) : filtered.length === 0 ? (
          <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <p className="font-body text-body-md text-light-on-surface-variant">Nenhuma proposta encontrada.</p>
          </section>
        ) : (
          <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container">
                    <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Vaga e regime</th>
                    <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Remuneração</th>
                    <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Prazo / Data</th>
                    <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Status</th>
                    <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {filtered.map((o) => (
                    <tr key={o.id} className="hover:bg-light-surface-container/60">
                      <td className="px-4 py-4">
                        <p className="font-body text-body-md text-light-on-surface">{o.title}</p>
                        <p className="font-body text-body-sm text-light-on-surface-variant">{contractTypeLabel(o.contractType)}</p>
                      </td>
                      <td className="px-4 py-4 font-label text-label-md tabular-nums text-navy-900">{formatSalaryCents(o.salaryCents)}/mês</td>
                      <td className="px-4 py-4 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                        Expira em {new Date(o.expiresAt).toLocaleDateString("pt-BR")}
                      </td>
                      <td className="px-4 py-4">
                        <span className={`rounded px-2.5 py-0.5 font-label text-label-sm ${offerStatusColor(o.status)}`}>
                          {offerStatusLabel(o.status)}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <Link href={`/empresa/${params.companyId}/propostas/${o.id}`} className="rounded bg-light-primary px-3 py-1.5 font-label text-label-sm text-light-on-primary hover:bg-bridge-600">
                          Ver proposta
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
    </CompanyLayout>
  );
}