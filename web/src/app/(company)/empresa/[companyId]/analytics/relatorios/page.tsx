"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { CompanyLayout } from "@/components/company/company-layout";
import { ExportForm } from "@/components/company/analytics/export-form";
import { ExportHistoryTable } from "@/components/company/analytics/export-history-table";
import {
  getAnalyticsExportStatus,
  type AnalyticsExportJob,
} from "@/lib/company-api";

// Histórico local (TODO: substituir por GET /companies/{id}/analytics/exports quando o backend expor listagem)
type StoredExport = AnalyticsExportJob;

const STORAGE_KEY = (companyId: string) => `hb_analytics_exports_${companyId}`;

function loadHistory(companyId: string): StoredExport[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY(companyId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(companyId: string, items: StoredExport[]) {
  try {
    localStorage.setItem(STORAGE_KEY(companyId), JSON.stringify(items));
  } catch {
    // ignore
  }
}

async function fetchUpdatedHistory(companyId: string): Promise<StoredExport[]> {
  const local = loadHistory(companyId);
  // Atualiza status dos que ainda estão pendentes/processando
  const updated = await Promise.all(
    local.map(async (item) => {
      if (item.status === "pending" || item.status === "processing") {
        try {
          const fresh = await getAnalyticsExportStatus(item.jobId);
          return { ...item, ...fresh };
        } catch {
          return item;
        }
      }
      return item;
    })
  );
  saveHistory(companyId, updated);
  return updated;
}

export default function RelatoriosPage() {
  const params = useParams<{ companyId: string }>();
  const [history, setHistory] = React.useState<StoredExport[]>([]);

  const reload = React.useCallback(async () => {
    const updated = await fetchUpdatedHistory(params.companyId);
    setHistory(updated);
  }, [params.companyId]);

  React.useEffect(() => {
    let active = true;

    (async () => {
      const updated = await fetchUpdatedHistory(params.companyId);
      if (active) setHistory(updated);
    })();

    return () => { active = false; };
  }, [params.companyId]);

  return (
    <CompanyLayout title="Analytics e relatórios">
      <div className="flex flex-col gap-gutter-lg">
        <ExportForm companyId={params.companyId} onCreated={reload} />

        <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
          <div className="flex items-center justify-between border-b border-light-outline-variant px-gutter-lg py-4">
            <h2 className="font-title text-title-lg text-navy-900">
              Exportações recentes
            </h2>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Arquivos ficam disponíveis por 15 dias
            </span>
          </div>
          <ExportHistoryTable items={history} onRefresh={reload} />
        </section>
      </div>
    </CompanyLayout>
  );
}
