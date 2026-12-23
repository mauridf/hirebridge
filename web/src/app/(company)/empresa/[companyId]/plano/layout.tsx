"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { path: "", label: "Assinatura e uso" },
  { path: "/trocar", label: "Trocar plano" },
  { path: "/faturamento", label: "Faturamento e NF-e" },
];

export default function PlanoLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ companyId: string }>();
  const pathname = usePathname();
  const base = `/empresa/${params.companyId}/plano`;

  return (
    <div className="mx-auto flex w-full max-w-275 flex-col gap-gutter-lg">
      <nav
        aria-label="Seções de plano e faturamento"
        className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3"
      >
        {TABS.map((tab) => {
          const href = `${base}${tab.path}`;
          const active =
            tab.path === ""
              ? pathname === base
              : pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={tab.path}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded px-3.5 py-1.5 font-label text-label-md transition-colors",
                active
                  ? "bg-light-primary-container text-light-on-primary-container"
                  : "text-light-on-surface-variant hover:bg-light-surface"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
