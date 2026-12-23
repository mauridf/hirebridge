"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import type { JobListItem } from "@/lib/company-api";

export type AnalyticsPeriod = "30d" | "90d" | "year";

interface AnalyticsFiltersProps {
  period: AnalyticsPeriod;
  onPeriodChange: (p: AnalyticsPeriod) => void;
  jobs: JobListItem[];
  jobId: string;
  onJobChange: (jobId: string) => void;
  onExport?: () => void;
  exportDisabled?: boolean;
}

const PERIODS: { value: AnalyticsPeriod; label: string }[] = [
  { value: "30d", label: "Últimos 30 dias" },
  { value: "90d", label: "Últimos 90 dias" },
  { value: "year", label: "Ano de 2026" },
];

export function AnalyticsFilters({
  period,
  onPeriodChange,
  jobs,
  jobId,
  onJobChange,
  onExport,
  exportDisabled,
}: AnalyticsFiltersProps) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <select
          aria-label="Período"
          value={period}
          onChange={(e) => onPeriodChange(e.target.value as AnalyticsPeriod)}
          className="rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
        >
          {PERIODS.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>

        <select
          aria-label="Filtrar por vaga"
          value={jobId}
          onChange={(e) => onJobChange(e.target.value)}
          className="rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
        >
          <option value="">Todas as vagas ({jobs.length})</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>{j.title}</option>
          ))}
        </select>
      </div>

      {onExport && (
        <Button
          type="button"
          variant="outline"
          onClick={onExport}
          disabled={exportDisabled}
        >
          <Download className="h-4 w-4" />
          Exportar relatório
        </Button>
      )}
    </section>
  );
}
