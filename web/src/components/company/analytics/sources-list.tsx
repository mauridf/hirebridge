"use client";

import * as React from "react";
import { sourceLabel } from "@/lib/company-api";

export interface SourceItem {
  source: string;
  count: number;
  percentage: number;
}

interface SourcesListProps {
  sources: SourceItem[];
}

export function SourcesList({ sources }: SourcesListProps) {
  return (
    <article className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
      <h2 className="font-headline text-headline-sm text-navy-900">
        Origem das candidaturas
      </h2>
      <div className="divide-y divide-light-outline-variant">
        {sources.length === 0 ? (
          <p className="py-2.5 font-body text-body-sm text-light-on-surface-variant">
            Sem dados no período.
          </p>
        ) : (
          sources.map((s) => (
            <div
              key={s.source}
              className="flex items-center justify-between py-2.5"
            >
              <span className="font-body text-body-md text-light-on-surface">
                {sourceLabel(s.source)}
              </span>
              <span className="font-label text-label-md tabular-nums text-navy-900">
                {s.percentage.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}% ({s.count})
              </span>
            </div>
          ))
        )}
      </div>
    </article>
  );
}
