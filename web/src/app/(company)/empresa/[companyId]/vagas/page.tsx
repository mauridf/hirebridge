"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Search } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Input } from "@/components/ui/input";
import {
  listCompanyJobs,
  jobStatusLabel,
  jobStatusColor,
  workModelLabel,
  seniorityLabel,
  contractTypeLabel,
  type PagedJobs,
} from "@/lib/company-api";

const STATUS_FILTERS = [
  { key: "", label: "Todas" },
  { key: "published", label: "Publicadas" },
  { key: "paused", label: "Pausadas" },
  { key: "draft", label: "Rascunhos" },
  { key: "closed", label: "Encerradas" },
];

function jobLocationLabel(job: { workModel: string; location?: { city?: string; state?: string } | null }): string {
  const city = job.location?.city?.trim();
  const state = job.location?.state?.trim();
  if (city && state) return `${city}, ${state}`;
  if (city) return city;
  if (state) return state;
  return job.workModel === "remote" ? "Remoto" : "Local não informado";
}

export default function EmpresaVagasPage() {
  const params = useParams<{ companyId: string }>();
  const [data, setData] = React.useState<PagedJobs | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [status, setStatus] = React.useState("");
  const [q, setQ] = React.useState("");

  React.useEffect(() => {
    let active = true;

    async function fetchJobs() {
      try {
        const res = await listCompanyJobs(params.companyId, {
          status: status || undefined,
          q: q || undefined,
          page: 1,
          pageSize: 20,
        });
        if (active) setData(res);
      } catch {
        if (active) toast.error("Não foi possível carregar as vagas.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchJobs();
    return () => { active = false; };
  }, [params.companyId, status, q]);

  return (
    <CompanyLayout title="Vagas">
      <div className="flex flex-col gap-gutter-lg">
        {/* Filtros */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => { setStatus(f.key); setLoading(true); }}
                className={`rounded-full px-3.5 py-1.5 font-label text-label-sm ${
                  status === f.key
                    ? "bg-navy-900 text-dark-on-surface"
                    : "border border-light-outline bg-light-surface text-light-on-surface hover:bg-light-surface-container"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); setLoading(true); }} placeholder="Buscar por título ou área..." className="pl-10" />
          </div>
        </div>

        {/* Tabela */}
        {loading ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando vagas...</p>
        ) : !data || data.items.length === 0 ? (
          <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <p className="font-body text-body-md text-light-on-surface-variant">Nenhuma vaga encontrada com esses filtros.</p>
          </section>
        ) : (
          <div className="w-full overflow-x-auto rounded-md border border-light-outline-variant bg-light-surface">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container">
                  <th className="px-5 py-3.5 font-label text-label-md text-light-on-surface-variant">Vaga</th>
                  <th className="px-5 py-3.5 font-label text-label-md text-light-on-surface-variant">Modelo / Local</th>
                  <th className="px-5 py-3.5 font-label text-label-md text-light-on-surface-variant">Candidaturas</th>
                  <th className="px-5 py-3.5 font-label text-label-md text-light-on-surface-variant">Status</th>
                  <th className="px-5 py-3.5 text-right font-label text-label-md text-light-on-surface-variant">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {data.items.map((j) => (
                  <tr key={j.id} className="hover:bg-light-surface-container-low">
                    <td className="px-5 py-4">
                      <p className="font-title text-title-md text-light-on-surface">{j.title}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {j.area ?? "Geral"} · {seniorityLabel(j.seniority)} · {contractTypeLabel(j.contractType)}
                      </p>
                    </td>
                    <td className="px-5 py-4 font-body text-body-md text-light-on-surface-variant">
                      {workModelLabel(j.workModel)} · {jobLocationLabel(j)}
                    </td>
                    <td className="px-5 py-4 font-body text-body-md tabular-nums text-light-on-surface">{j.applicationsCount}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 font-label text-label-sm ${jobStatusColor(j.status)}`}>
                        {jobStatusLabel(j.status)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/empresa/${params.companyId}/vagas/${j.id}/editar`}
                          className="rounded border border-light-outline bg-light-surface px-3 py-1.5 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container"
                        >
                          Editar
                        </Link>
                        <Link
                          href={`/empresa/${params.companyId}/vagas/${j.id}/candidatos`}
                          className="rounded border border-light-outline bg-light-surface px-3 py-1.5 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container"
                        >
                          Candidatos
                        </Link>
                        <Link
                          href={`/empresa/${params.companyId}/vagas/${j.id}/pipeline`}
                          className="rounded bg-light-primary px-3 py-1.5 font-label text-label-sm text-light-on-primary hover:bg-bridge-600"
                        >
                          Abrir pipeline
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </CompanyLayout>
  );
}