"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  exportFormatLabel,
  exportFormatColor,
  exportStatusLabel,
  exportReportTypeLabel,
  getAnalyticsExportStatus,
  type AnalyticsExportJob,
} from "@/lib/company-api";
import { cn } from "@/lib/utils";

interface ExportHistoryTableProps {
  items: AnalyticsExportJob[];
  onRefresh: () => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function formatBytes(bytes?: number): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ExportHistoryTable({ items, onRefresh }: ExportHistoryTableProps) {
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function handleRefreshOne(id: string) {
    setBusyId(id);
    try {
      const status = await getAnalyticsExportStatus(id);
      if (status.status === "ready" && status.downloadUrl) {
        toast.success("Relatório pronto para download.");
      } else if (status.status === "failed") {
        toast.error("A geração do relatório falhou.");
      } else {
        toast.info(`Status: ${exportStatusLabel(status.status)}`);
      }
      onRefresh();
    } catch {
      toast.error("Não foi possível verificar o status.");
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return (
      <p className="px-gutter-lg py-6 font-body text-body-md text-light-on-surface-variant">
        Nenhuma exportação gerada ainda.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
            <th className="px-gutter-lg py-3 font-label text-label-md text-light-on-surface-variant">Relatório</th>
            <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Gerado por</th>
            <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Data</th>
            <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Formato</th>
            <th className="px-gutter-lg py-3 text-right font-label text-label-md text-light-on-surface-variant">Download</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-light-outline-variant">
          {items.map((item) => (
            <tr key={item.jobId}>
              <td className="px-gutter-lg py-3.5">
                <p className="font-label text-label-lg text-navy-900">
                  {exportReportTypeLabel(item.reportType)}
                </p>
                {item.periodFrom && item.periodTo && (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {formatDate(item.periodFrom)} – {formatDate(item.periodTo)}
                  </p>
                )}
              </td>
              <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant">
                {item.generatedBy ?? "—"}
              </td>
              <td className="px-4 py-3.5 font-mono text-mono-md tabular-nums text-light-on-surface-variant">
                {formatDate(item.createdAt)}
              </td>
              <td className="px-4 py-3.5">
                <span className={cn(
                  "inline-flex rounded-full px-2.5 py-0.5 font-mono text-mono-md",
                  exportFormatColor(item.format)
                )}>
                  {exportFormatLabel(item.format)}
                </span>
              </td>
              <td className="px-gutter-lg py-3.5 text-right">
                {item.status === "ready" && item.downloadUrl ? (
                  <a
                    href={item.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Baixar ({formatBytes(item.sizeBytes)})
                  </a>
                ) : item.status === "failed" ? (
                  <span className="font-body text-body-sm text-danger">Falhou</span>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busyId === item.jobId}
                    onClick={() => handleRefreshOne(item.jobId)}
                  >
                    {busyId === item.jobId ? "..." : exportStatusLabel(item.status)}
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
