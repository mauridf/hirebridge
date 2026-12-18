"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  User,
  FileText,
  Send,
  Sparkles,
  CalendarDays,
  Handshake,
  Shield,
  Settings,
  HelpCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/app/inicio", label: "Início", icon: Home },
  { href: "/app/perfil", label: "Perfil", icon: User },
  { href: "/app/curriculos", label: "Currículos", icon: FileText },
  { href: "/app/candidaturas", label: "Candidaturas", icon: Send },
  { href: "/app/recomendadas", label: "Recomendadas", icon: Sparkles },
  { href: "/app/entrevistas", label: "Entrevistas", icon: CalendarDays },
  { href: "/app/propostas", label: "Propostas", icon: Handshake },
  { href: "/app/privacidade", label: "Privacidade", icon: Shield },
];

const FOOTER = [
  { href: "/app/configuracoes", label: "Configurações", icon: Settings },
  { href: "/app/ajuda", label: "Ajuda", icon: HelpCircle },
];

export function CandidateSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden min-h-screen w-64 shrink-0 flex-col justify-between border-r border-light-outline-variant bg-light-surface p-gutter-md lg:flex">
      <div className="flex flex-col gap-gutter-lg">
        <Link href="/app/inicio" className="flex items-center gap-2.5 px-2 py-1">
          <svg width="28" height="20" viewBox="0 0 32 24" fill="none" aria-hidden="true">
            <path d="M3 20C3 10.611 8.82 3 16 3C23.18 3 29 10.611 29 20" stroke="#00A6A6" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M9 20C9 14.477 12.134 10 16 10C19.866 10 23 14.477 23 20" stroke="#0B1B33" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <span className="font-headline text-headline-sm text-navy-900">HireBridge</span>
        </Link>

        <nav aria-label="Menu do candidato" className="flex flex-col gap-1">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded px-3 py-2.5 font-label text-label-lg transition-colors",
                  active
                    ? "bg-light-primary-container text-light-on-primary-container"
                    : "text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-1 border-t border-light-outline-variant pt-4">
        {FOOTER.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded px-3 py-2 font-label text-label-md text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface"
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