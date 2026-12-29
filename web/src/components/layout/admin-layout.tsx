"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  Briefcase,
  Building2,
  ClipboardList,
  CreditCard,
  Flag,
  History,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Receipt,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserRound,
  Users,
  Wallet,
  Webhook,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/providers/auth-provider";
import { initials } from "@/lib/admin-api";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  exact?: boolean;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const ICON_SIZE = 16;

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Visão geral",
    items: [
      {
        href: "/admin/cockpit",
        label: "Cockpit",
        icon: <LayoutDashboard size={ICON_SIZE} aria-hidden="true" />,
      },
    ],
  },
  {
    label: "Plataforma",
    items: [
      {
        href: "/admin/empresas",
        label: "Empresas",
        icon: <Building2 size={ICON_SIZE} aria-hidden="true" />,
      },
      {
        href: "/admin/usuarios",
        label: "Usuários",
        icon: <Users size={ICON_SIZE} aria-hidden="true" />,
      },
      {
        href: "/admin/candidatos",
        label: "Candidatos",
        icon: <UserRound size={ICON_SIZE} aria-hidden="true" />,
      },
      {
        href: "/admin/vagas",
        label: "Vagas",
        icon: <Briefcase size={ICON_SIZE} aria-hidden="true" />,
      },
      {
        href: "/admin/candidaturas",
        label: "Candidaturas",
        icon: <ClipboardList size={ICON_SIZE} aria-hidden="true" />,
      },
    ],
  },
  {
    label: "Financeiro",
    items: [
      {
        href: "/admin/planos",
        label: "Planos",
        icon: <CreditCard size={ICON_SIZE} aria-hidden="true" />,
      },
      {
        href: "/admin/assinaturas",
        label: "Assinaturas",
        icon: <Receipt size={ICON_SIZE} aria-hidden="true" />,
      },
      {
        href: "/admin/financeiro",
        label: "Financeiro",
        icon: <Wallet size={ICON_SIZE} aria-hidden="true" />,
      },
    ],
  },
  {
    label: "Operações",
    items: [
      {
        href: "/admin/ia",
        label: "IA & Custos",
        icon: <Sparkles size={ICON_SIZE} aria-hidden="true" />,
      },
      {
        href: "/admin/moderacao",
        label: "Moderação",
        icon: <ShieldAlert size={ICON_SIZE} aria-hidden="true" />,
      },
      {
        href: "/admin/lgpd",
        label: "LGPD",
        icon: <ShieldCheck size={ICON_SIZE} aria-hidden="true" />,
      },
      {
        href: "/admin/auditoria",
        label: "Auditoria",
        icon: <History size={ICON_SIZE} aria-hidden="true" />,
      },
    ],
  },
  {
    label: "Sistema",
    items: [
      {
        href: "/admin/configuracoes",
        label: "Configurações",
        icon: <Settings size={ICON_SIZE} aria-hidden="true" />,
        exact: true,
      },
      {
        href: "/admin/integracoes",
        label: "Webhooks globais",
        icon: <Webhook size={ICON_SIZE} aria-hidden="true" />,
      },
      {
        href: "/admin/feature-flags",
        label: "Feature flags",
        icon: <Flag size={ICON_SIZE} aria-hidden="true" />,
      },
      {
        href: "/admin/saude",
        label: "Saúde",
        icon: <Activity size={ICON_SIZE} aria-hidden="true" />,
      },
      {
        href: "/admin/suporte",
        label: "Suporte",
        icon: <LifeBuoy size={ICON_SIZE} aria-hidden="true" />,
      },
    ],
  },
];

function isItemActive(pathname: string, item: NavItem): boolean {
  if (item.href === "/admin/cockpit") {
    return pathname === "/admin" || pathname === "/admin/" || pathname === "/admin/cockpit";
  }
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function findActiveItem(pathname: string): NavItem | null {
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (isItemActive(pathname, item)) return item;
    }
  }
  return null;
}

function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <svg width="28" height="21" viewBox="0 0 32 24" fill="none" aria-hidden="true">
        <path
          d="M3 20C3 10.611 8.82 3 16 3C23.18 3 29 10.611 29 20"
          stroke="#FF6B4A"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M9 20C9 14.477 12.134 10 16 10C19.866 10 23 14.477 23 20"
          stroke="#F8FAFC"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <div className="leading-tight">
        <p className="font-headline text-title-md text-dark-on-surface">HireBridge</p>
        <p className="font-label text-label-sm uppercase tracking-widest text-dark-on-surface-variant">
          Admin
        </p>
      </div>
    </div>
  );
}

function SidebarNav({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Navegação do SuperAdmin" className="flex flex-col gap-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          <p className="px-3 pb-1 font-label text-label-sm uppercase tracking-widest text-dark-on-surface-variant/70">
            {group.label}
          </p>
          {group.items.map((item) => {
            const active = isItemActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg border px-3 py-2 font-label text-label-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-dark-primary/60",
                  active
                    ? "border-dark-outline bg-dark-surface-container text-dark-on-surface"
                    : "border-transparent text-dark-on-surface-variant hover:bg-dark-surface-container/70 hover:text-dark-on-surface"
                )}
              >
                <span
                  className={cn("shrink-0", active ? "text-dark-primary" : "text-dark-on-surface-variant")}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
                {active && (
                  <span
                    className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-dark-primary"
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      onNavigate?.();
    } catch {
      setLoggingOut(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 border-t border-dark-outline-variant pt-4">
      {user && (
        <div className="flex items-center gap-2.5 px-1">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-dark-surface-container-high font-label text-label-md text-dark-on-surface">
            {initials(user.fullName || user.email)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-label text-label-md text-dark-on-surface">{user.fullName}</p>
            <p className="truncate font-body text-body-sm text-dark-on-surface-variant">{user.email}</p>
          </div>
        </div>
      )}
      <Link
        href="/app"
        onClick={onNavigate}
        className="flex items-center justify-between gap-2 rounded-lg border border-dark-outline bg-dark-surface-container px-3 py-2 font-label text-label-md text-dark-on-surface transition-colors hover:bg-dark-surface-container-high"
      >
        <span>Voltar ao app</span>
        <ArrowUpRight size={14} aria-hidden="true" />
      </Link>
      <button
        type="button"
        onClick={() => void handleLogout()}
        disabled={loggingOut}
        className="flex items-center gap-2 rounded-lg px-3 py-2 font-label text-label-md text-dark-on-surface-variant transition-colors hover:bg-dark-surface-container hover:text-dark-on-surface disabled:opacity-50"
      >
        <LogOut size={15} aria-hidden="true" />
        {loggingOut ? "Saindo..." : "Sair"}
      </button>
    </div>
  );
}

export function AdminLayout({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname() ?? "/admin/cockpit";
  const { user } = useAuth();
  // Guarda em qual rota o menu móvel foi aberto: ao navegar, ele fecha sozinho.
  const [mobileOpenAt, setMobileOpenAt] = React.useState<string | null>(null);
  const mobileOpen = mobileOpenAt === pathname;
  const setMobileOpen = React.useCallback(
    (open: boolean) => {
      setMobileOpenAt(open ? pathname : null);
    },
    [pathname]
  );
  const activeItem = findActiveItem(pathname);

  return (
    <div
      className={cn(
        "flex min-h-screen bg-dark-surface font-body text-dark-on-surface",
        className
      )}
    >
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-dark-outline-variant bg-dark-surface-container-low lg:flex">
        <div className="flex items-center justify-between px-gutter-lg py-gutter-md">
          <Link
            href="/admin/cockpit"
            className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-dark-primary/60"
          >
            <BrandMark />
          </Link>
          <span className="rounded-full border border-dark-outline bg-dark-surface-container px-2 py-0.5 font-mono text-[10px] text-dark-on-surface-variant">
            SUPERADMIN
          </span>
        </div>
        <div className="flex-1 overflow-y-auto px-gutter-md py-gutter-sm">
          <SidebarNav pathname={pathname} />
        </div>
        <div className="px-gutter-md pb-gutter-md">
          <SidebarFooter />
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            className="absolute inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            aria-label="Menu do SuperAdmin"
            className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-dark-outline-variant bg-dark-surface-container-low shadow-xl"
          >
            <div className="flex items-center justify-between px-gutter-md py-gutter-md">
              <Link
                href="/admin/cockpit"
                onClick={() => setMobileOpen(false)}
                className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-dark-primary/60"
              >
                <BrandMark />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Fechar menu"
                className="rounded-md p-1.5 text-dark-on-surface-variant transition-colors hover:bg-dark-surface-container hover:text-dark-on-surface"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-gutter-md py-gutter-sm">
              <SidebarNav pathname={pathname} onNavigate={() => setMobileOpen(false)} />
            </div>
            <div className="px-gutter-md pb-gutter-md">
              <SidebarFooter onNavigate={() => setMobileOpen(false)} />
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-dark-outline-variant bg-dark-surface/95 px-gutter-md backdrop-blur lg:px-gutter-xl">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu"
              aria-expanded={mobileOpen}
              className="rounded-lg border border-dark-outline bg-dark-surface-container p-2 text-dark-on-surface transition-colors hover:bg-dark-surface-container-high lg:hidden"
            >
              <Menu size={16} aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="truncate font-label text-label-sm uppercase tracking-widest text-dark-on-surface-variant">
                SuperAdmin
              </p>
              <p className="truncate font-headline text-title-md text-dark-on-surface">
                {activeItem?.label ?? "Painel administrativo"}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/app"
              className="hidden items-center gap-1.5 rounded-lg border border-dark-outline bg-dark-surface-container px-3 py-1.5 font-label text-label-md text-dark-on-surface transition-colors hover:bg-dark-surface-container-high sm:inline-flex"
            >
              Voltar ao app
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            {user && (
              <span
                className="flex size-8 items-center justify-center rounded-full bg-dark-surface-container-high font-label text-label-sm text-dark-on-surface"
                title={`${user.fullName} · ${user.email}`}
              >
                {initials(user.fullName || user.email)}
              </span>
            )}
          </div>
        </header>
        <main className="flex-1 p-gutter-md lg:p-gutter-xl">
          <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-gutter-lg">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
