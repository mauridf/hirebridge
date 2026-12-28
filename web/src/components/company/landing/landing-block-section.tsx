"use client";

import * as React from "react";

interface LandingBlockSectionProps {
  number: number;
  title: string;
  badge?: string;
  children: React.ReactNode;
}

export function LandingBlockSection({
  number,
  title,
  badge,
  children,
}: LandingBlockSectionProps) {
  return (
    <article className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-title text-title-md text-navy-900">
          {number}. {title}
        </h2>
        {badge && (
          <span className="font-label text-label-sm text-bridge-700">
            {badge}
          </span>
        )}
      </div>
      {children}
    </article>
  );
}
