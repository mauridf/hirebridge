"use client";

import * as React from "react";

export interface TimeToHireStage {
  from: string;
  to: string;
  averageDays: number;
}

interface TimeToHireListProps {
  stages: TimeToHireStage[];
}

export function TimeToHireList({ stages }: TimeToHireListProps) {
  return (
    <article className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
      <h2 className="font-headline text-headline-sm text-navy-900">
        Tempo médio por etapa
      </h2>
      <div className="divide-y divide-light-outline-variant">
        {stages.length === 0 ? (
          <p className="py-2.5 font-body text-body-sm text-light-on-surface-variant">
            Sem dados no período.
          </p>
        ) : (
          stages.map((s, idx) => {
            const isLast = idx === stages.length - 1;
            return (
              <div
                key={`${s.from}-${s.to}`}
                className="flex items-center justify-between py-2.5"
              >
                <span className="font-body text-body-md text-light-on-surface">
                  {s.from} → {s.to}
                </span>
                <span
                  className={
                    isLast
                      ? "font-label text-label-md tabular-nums text-bridge-700"
                      : "font-label text-label-md tabular-nums text-navy-900"
                  }
                >
                  {s.averageDays.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} dias
                </span>
              </div>
            );
          })
        )}
      </div>
    </article>
  );
}
