"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { Download, Search } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { listTalentPool, type TalentPoolItem } from "@/lib/company-api";

export default function BancoTalentosPage() {
  const params = useParams<{ companyId: string }>();
  const [items, setItems] = React.useState<TalentPoolItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [q, setQ] = React.useState("");

  function exportCsv() {
    if (items.length === 0) return;
    const header = ["Nome", "Headline", "Tags", "Expira em", "Notas"];
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = items.map((t) => [
      t.candidateName,
      t.headline ?? "",
      t.tags.join("; "),
      new Date(t.expiresAt).toLocaleDateString("pt-BR"),
      t.notes ?? "",
    ].map(escape).join(","));
    const csv = [header.map(escape).join(","), ...rows].join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "banco-de-talentos.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  React.useEffect(() => {
    let active = true;

    async function fetchTalents() {
      try {
        const list = await listTalentPool(params.companyId, q || undefined);
        if (active) setItems(list);
      } catch {
        if (active) setItems([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchTalents();
    return () => { active = false; };
  }, [params.companyId, q]);

  return (
    <CompanyLayout title="Banco de talentos">
      <div className="flex flex-col gap-gutter-lg">
        {/* Resumo + ações */}
        <section className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-md text-navy-900">Talentos salvos e histórico de processos</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Pesquise por habilidades, tags internas ou notas de entrevistas anteriores para reativar candidatos qualificados.
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <Button type="button" variant="outline" onClick={exportCsv} disabled={items.length === 0}>
              <Download className="h-4 w-4" /> Exportar CSV
            </Button>
          </div>
        </section>

        {/* Busca */}
        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-md">
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); setLoading(true); }} placeholder="Buscar por nome, cargo, habilidade ou tag..." className="pl-10" />
          </div>
        </section>

        {/* Tabela */}
        {loading ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando talentos...</p>
        ) : items.length === 0 ? (
          <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Nenhum talento no banco de talentos ainda. Adicione candidatos a partir das candidaturas ou convites.
            </p>
          </section>
        ) : (
          <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container">
                    <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Candidato</th>
                    <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Cargo e localização</th>
                    <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Tags</th>
                    <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">Expira em</th>
                    <th className="px-4 py-3 text-right font-label text-label-sm text-light-on-surface-variant">Notas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {items.map((t) => (
                    <tr key={t.id} className="transition-colors hover:bg-light-surface-container/60">
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bridge-500 font-label text-label-sm text-light-on-primary">
                            {t.candidateName.split(" ").slice(0, 2).map((p) => p[0]?.toUpperCase()).join("")}
                          </div>
                          <div>
                            <p className="font-label text-label-md text-navy-900">{t.candidateName}</p>
                            <p className="font-body text-body-sm text-light-on-surface-variant">{t.headline ?? "Candidato"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-body text-body-md text-light-on-surface">{t.headline ?? "—"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {t.tags.length === 0 && <span className="font-body text-body-sm text-light-on-surface-variant">—</span>}
                          {t.tags.map((tag) => (
                            <span key={tag} className="rounded bg-light-surface-container px-2 py-0.5 font-label text-label-sm text-navy-900">{tag}</span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-4 font-body text-body-sm tabular-nums text-light-on-surface-variant">
                        {new Date(t.expiresAt).toLocaleDateString("pt-BR")}
                      </td>
                      <td className="max-w-xs px-4 py-4 text-right font-body text-body-sm text-light-on-surface-variant">
                        {t.notes?.trim() ? t.notes : "—"}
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