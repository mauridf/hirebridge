"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { ExportForm } from "@/components/company/analytics/export-form";
import { ExportHistoryTable } from "@/components/company/analytics/export-history-table";
import { Button } from "@/components/ui/button";
import {
  listAnalyticsExports,
  type AnalyticsExportJob,
} from "@/lib/company-api";

export default function RelatoriosPage() {
  const params = useParams<{ companyId: string }>();
  const [history, setHistory] = React.useState<AnalyticsExportJob[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const reload = React.useCallback(async () => {
    setRefreshing(true);
    try {
      const items = await listAnalyticsExports(params.companyId);
      setHistory(items);
      setError(null);
    } catch {
      setError("Não foi possível carregar o histórico de exportações.");
      setHistory([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [params.companyId]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const items = await listAnalyticsExports(params.companyId);
        if (!active) return;
        setHistory(items);
        setError(null);
      } catch {
        if (active) {
          setError("Não foi possível carregar o histórico de exportações.");
          setHistory([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.companyId]);

  return (
    <CompanyLayout title="Analytics e relatórios">
      <div className="flex flex-col gap-gutter-lg">
        <ExportForm companyId={params.companyId} onCreated={reload} />

        <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant px-gutter-lg py-4">
            <h2 className="font-title text-title-lg text-navy-900">
              Exportações recentes
            </h2>
            <div className="flex items-center gap-3">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Arquivos ficam disponíveis por 15 dias
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void reload()}
                disabled={refreshing}
              >
                <RefreshCw className={refreshing ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
                {refreshing ? "Atualizando..." : "Atualizar"}
              </Button>
            </div>
          </div>
          {loading ? (
            <p className="px-gutter-lg py-6 font-body text-body-sm text-light-on-surface-variant">
              Carregando exportações...
            </p>
          ) : error ? (
            <div className="flex flex-col items-start gap-2 px-gutter-lg py-6">
              <p role="alert" className="font-body text-body-md text-danger">{error}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void reload()}>
                Tentar novamente
              </Button>
            </div>
          ) : (
            <ExportHistoryTable items={history} onRefresh={reload} />
          )}
        </section>
      </div>
    </CompanyLayout>
  );
}
