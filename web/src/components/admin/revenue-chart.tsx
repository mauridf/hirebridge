"use client";

import { formatBRL, formatCompactBRL, type AdminRevenuePoint } from "@/lib/admin-api";

const MONTHS_SHORT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

export function monthLabel(raw: string): string {
  const match = /^(\d{4})-(\d{2})/.exec(raw);
  if (match) {
    const monthIndex = Number(match[2]) - 1;
    if (monthIndex >= 0 && monthIndex < 12) {
      return `${MONTHS_SHORT[monthIndex]}/${match[1].slice(2)}`;
    }
  }
  return raw || "—";
}

export function RevenueBarChart({
  series,
  emptyLabel = "Sem dados de receita no período.",
  caption,
}: {
  series: AdminRevenuePoint[];
  emptyLabel?: string;
  caption?: string;
}) {
  if (series.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-dark-outline px-4 py-10 text-center font-body text-body-sm text-dark-on-surface-variant">
        {emptyLabel}
      </p>
    );
  }

  const values = series.map((point) => Math.max(0, point.revenueCents || point.mrrCents));
  const max = Math.max(...values, 1);

  return (
    <div className="flex flex-col gap-3">
      <div
        className="flex h-52 items-end gap-1.5 sm:gap-2"
        role="img"
        aria-label={`Gráfico de barras de receita dos últimos ${series.length} meses`}
      >
        {series.map((point, index) => {
          const value = values[index];
          const heightPct = Math.max(2, Math.round((value / max) * 100));
          const isLast = index === series.length - 1;
          const label = monthLabel(point.month);
          return (
            <div
              key={`${point.month}-${index}`}
              className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
              title={`${label}: ${formatBRL(value)} · MRR ${formatBRL(point.mrrCents)}`}
            >
              <span className="hidden font-label text-[10px] tabular-nums text-dark-on-surface-variant opacity-0 transition-opacity group-hover:opacity-100 sm:block">
                {formatCompactBRL(value)}
              </span>
              <div className="flex w-full flex-1 items-end justify-center">
                <div
                  className={
                    isLast
                      ? "w-full max-w-10 rounded-t-md bg-coral-500 transition-colors group-hover:bg-coral-500/80"
                      : "w-full max-w-10 rounded-t-md bg-bridge-500/75 transition-colors group-hover:bg-bridge-500"
                  }
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span className="w-full truncate text-center font-label text-[10px] text-dark-on-surface-variant">
                {label}
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 font-body text-body-sm text-dark-on-surface-variant">
        <span>{caption ?? `Receita mensal (últimos ${series.length} meses)`}</span>
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-sm bg-bridge-500" aria-hidden="true" />
            Receita
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-sm bg-coral-500" aria-hidden="true" />
            Mês atual
          </span>
        </span>
      </div>
    </div>
  );
}
