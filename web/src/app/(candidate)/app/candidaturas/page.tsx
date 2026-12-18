"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Send } from "lucide-react";
import {
  listApplications,
  statusLabel,
  statusColor,
  type ApplicationListItem,
} from "@/lib/candidate-api";

export default function CandidaturasPage() {
  const [items, setItems] = React.useState<ApplicationListItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter] = React.useState<string>("all");

  React.useEffect(() => {
    (async () => {
      try {
        const list = await listApplications();
        setItems(list);
      } catch {
        toast.error("Não foi possível carregar as candidaturas.");
        setItems([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = filter === "all" ? items : items.filter((a) => a.status === filter);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <h2 className="font-headline text-headline-md text-navy-900">Minhas candidaturas</h2>
        <p className="font-body text-body-md text-light-on-surface-variant">Acompanhe o status de cada candidatura e os próximos passos.</p>
      </div>

      <nav aria-label="Filtros de status" className="flex flex-wrap gap-2 border-b border-light-outline-variant pb-3">
        {[
          { key: "all", label: "Todas" },
          { key: "received", label: "Recebidas" },
          { key: "screening", label: "Em triagem" },
          { key: "interview", label: "Entrevista" },
          { key: "offer", label: "Proposta" },
          { key: "hired", label: "Contratado" },
          { key: "rejected", label: "Não selecionado" },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`rounded px-3.5 py-1.5 font-label text-label-md ${
              filter === f.key
                ? "bg-light-primary-container text-light-on-primary-container"
                : "text-light-on-surface-variant hover:bg-light-surface"
            }`}
          >
            {f.label}
          </button>
        ))}
      </nav>

      {loading && <p className="font-body text-body-sm text-light-on-surface-variant">Carregando candidaturas...</p>}

      {!loading && filtered.length === 0 && (
        <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div className="flex flex-col items-start gap-3">
            <Send className="h-6 w-6 text-light-on-surface-variant" />
            <p className="font-body text-body-md text-light-on-surface-variant">
              Nenhuma candidatura encontrada. Explore as vagas recomendadas e candidate-se.
            </p>
            <Link href="/app/recomendadas" className="rounded bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-bridge-600">
              Ver vagas recomendadas
            </Link>
          </div>
        </section>
      )}

      {!loading && filtered.length > 0 && (
        <section className="flex flex-col gap-3">
          {filtered.map((a) => (
            <article key={a.id} className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-6 transition-colors hover:border-bridge-500">
              <div className="flex flex-col gap-1">
                <h3 className="font-title text-title-lg text-navy-900">{a.jobTitle}</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {a.companyName} · Candidatura enviada em {new Date(a.appliedAt).toLocaleDateString("pt-BR")}
                </p>
                {a.stageName && (
                  <p className="font-body text-body-sm text-light-on-surface-variant">Etapa atual: {a.stageName}</p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className={`rounded-full px-3 py-1 font-label text-label-sm ${statusColor(a.status)}`}>
                  {statusLabel(a.status)}
                </span>
                <Link
                  href={`/app/candidaturas/${a.id}`}
                  className="rounded border border-light-outline px-3 py-1.5 font-label text-label-sm text-navy-900 hover:bg-light-surface-container"
                >
                  Ver detalhe
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}