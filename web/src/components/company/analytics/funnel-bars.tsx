"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface FunnelStage {
  stage: string;
  count: number;
  conversionFromPrevious: number;
  conversionFromTotal: number;
}

interface FunnelBarsProps {
  stages: FunnelStage[];
  total: number;
  hireRate: number;
}

const STAGE_COLORS: Record<string, string> = {
  recebida: "bg-navy-900",
  triagem: "bg-bridge-700",
  entrevista: "bg-bridge-500",
  proposta: "bg-coral-500",
  contratado: "bg-success",
};

function colorForStage(stage: string): string {
  const key = stage
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return STAGE_COLORS[key] ?? "bg-navy-700";
}

function formatPercent(value: number): string {
  return `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
}

export function FunnelBars({ stages, total, hireRate }: FunnelBarsProps) {
  return (
    <section className="flex flex-col gap-5 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
      <div className="flex items-center justify-between">
        <h2 className="font-headline text-headline-sm text-navy-900">
          Conversão por etapa
        </h2>
        <span className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
          Taxa global de contratação: {formatPercent(hireRate)}
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {stages.map((s) => {
          const widthPct = total > 0 ? Math.max(2, (s.count / total) * 100) : 0;
          const isHired = s.stage.toLowerCase().includes("contrat");
          return (
            <div key={s.stage} className="grid grid-cols-12 items-center gap-3">
              <span className="col-span-3 font-label text-label-md text-navy-900">
                {s.stage}
              </span>
              <div className="col-span-7 h-7 overflow-hidden rounded bg-light-surface-container">
                <div
                  className={cn("h-7 rounded", colorForStage(s.stage))}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
              <span
                className={cn(
                  "col-span-2 text-right font-label text-label-md tabular-nums",
                  isHired ? "text-bridge-700" : "text-navy-900"
                )}
              >
                {s.count} ({formatPercent(s.conversionFromTotal)})
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
