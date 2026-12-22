"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Briefcase, Users, Calendar, FileText, Globe, BarChart3, UserCog, CreditCard, Settings, ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { CompanyDetail } from "@/lib/company-api";

interface CompanySidebarProps {
  company: CompanyDetail;
  activeJobs: number;
  role: string;
}

const NAV = [
  { href: "/empresa/inicio", label: "Início", icon: LayoutDashboard },
  { href: "/empresa/vagas", label: "Vagas", icon: Briefcase },
  { href: "/empresa/candidatos", label: "Banco de talentos", icon: Users },
  { href: "/empresa/entrevistas", label: "Entrevistas", icon: Calendar },
  { href: "/empresa/propostas", label: "Propostas", icon: FileText },
  { href: "/empresa/landing", label: "Landing page", icon: Globe },
  { href: "/empresa/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/empresa/equipe", label: "Equipe", icon: UserCog },
];

const FOOTER = [
  { href: "/empresa/plano", label: "Plano", icon: CreditCard },
  { href: "/empresa/configuracoes", label: "Configurações", icon: Settings },
];

export function CompanySidebar({ company, activeJobs, role }: CompanySidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="hidden min-h-screen w-64 shrink-0 flex-col justify-between bg-navy-900 p-gutter-md text-dark-on-surface lg:flex">
      <div className="flex flex-col gap-gutter-md">
        <div className="flex items-center gap-2.5 px-2 py-1">
          <svg width="28" height="20" viewBox="0 0 32 24" fill="none" aria-hidden="true">
            <path d="M3 20C3 10.611 8.82 3 16 3C23.18 3 29 10.611 29 20" stroke="#00A6A6" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M9 20C9 14.477 12.134 10 16 10C19.866 10 23 14.477 23 20" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <span className="font-headline text-headline-sm text-dark-on-surface">HireBridge</span>
        </div>

        <Link
          href="/selecionar-empresa"
          className="flex w-full items-center justify-between gap-2 rounded border border-dark-outline bg-navy-700 px-3 py-2.5 text-left transition-colors hover:border-dark-primary"
        >
          <div className="min-w-0">
            <p className="truncate font-label text-label-md text-dark-on-surface">{company.tradeName}</p>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              {role} · {activeJobs} vagas ativas
            </p>
          </div>
          <ChevronDown className="h-4 w-4 text-dark-on-surface-variant" />
        </Link>

        <nav aria-label="Menu da empresa" className="flex flex-col gap-1">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded px-3 py-2 font-label text-label-md transition-colors",
                  active
                    ? "bg-dark-primary-container text-dark-on-primary-container"
                    : "text-dark-on-surface-variant hover:bg-navy-700 hover:text-dark-on-surface"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-1 border-t border-dark-outline-variant pt-4">
        {FOOTER.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded px-3 py-2 font-label text-label-md text-dark-on-surface-variant hover:bg-navy-700 hover:text-dark-on-surface"
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </aside>
  );
}