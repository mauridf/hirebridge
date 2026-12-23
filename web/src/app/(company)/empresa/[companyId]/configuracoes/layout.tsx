"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { path: "", label: "Dados da empresa" },
  { path: "/integracoes", label: "Integrações e calendário" },
  { path: "/api-webhooks", label: "API e Webhooks" },
];

export default function ConfiguracoesLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ companyId: string }>();
  const pathname = usePathname();
  const base = `/empresa/${params.companyId}/configuracoes`;

  return (
    <div className="mx-auto flex w-full max-w-300 flex-col gap-gutter-lg">
      <nav
        aria-label="Submenu de configurações"
        className="flex items-center gap-2 border-b border-light-outline-variant pb-3"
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
                "rounded px-3 py-1.5 font-label text-label-md transition-colors",
                active
                  ? "bg-navy-900 text-dark-on-surface"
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
