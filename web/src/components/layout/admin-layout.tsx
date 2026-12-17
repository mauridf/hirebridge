import Link from "next/link";
import { cn } from "@/lib/utils";

interface AdminLayoutProps {
  children: React.ReactNode;
  className?: string;
}

export function AdminLayout({ children, className }: AdminLayoutProps) {
  return (
    <div className={cn("flex min-h-screen bg-dark-surface text-dark-on-surface", className)}>
      <aside className="hidden w-64 shrink-0 border-r border-dark-outline-variant bg-dark-surface-container-low p-gutter-md lg:flex lg:flex-col lg:justify-between">
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between px-2 py-1">
            <div className="flex items-center gap-2">
              <svg
                width="26"
                height="20"
                viewBox="0 0 32 24"
                fill="none"
                aria-hidden="true"
              >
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
              <span className="font-headline text-headline-sm text-dark-on-surface">
                Admin
              </span>
            </div>
            <span className="rounded-full bg-dark-secondary px-2 py-0.5 font-mono text-label-sm text-dark-on-secondary">
              PROD
            </span>
          </div>
          <nav className="flex flex-col gap-1">
            <Link
              href="/admin/cockpit"
              className="flex items-center gap-3 rounded border border-dark-outline bg-dark-surface-container px-3 py-2 font-label text-label-md text-dark-on-surface"
            >
              Cockpit
            </Link>
            <Link
              href="/admin/empresas"
              className="flex items-center gap-3 rounded px-3 py-2 font-label text-label-md text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface"
            >
              Empresas
            </Link>
            <Link
              href="/admin/usuarios"
              className="flex items-center gap-3 rounded px-3 py-2 font-label text-label-md text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface"
            >
              Usuários
            </Link>
            <Link
              href="/admin/vagas"
              className="flex items-center gap-3 rounded px-3 py-2 font-label text-label-md text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface"
            >
              Vagas
            </Link>
            <Link
              href="/admin/financeiro"
              className="flex items-center gap-3 rounded px-3 py-2 font-label text-label-md text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface"
            >
              Planos & Financeiro
            </Link>
            <Link
              href="/admin/ia"
              className="flex items-center gap-3 rounded px-3 py-2 font-label text-label-md text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface"
            >
              IA & Custos
            </Link>
            <Link
              href="/admin/moderacao"
              className="flex items-center justify-between gap-2 rounded px-3 py-2 font-label text-label-md text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface"
            >
              <span>Moderação</span>
              <span className="rounded-full bg-dark-secondary px-2 py-0.5 font-label text-label-sm text-dark-on-secondary tabular-nums">
                7
              </span>
            </Link>
            <Link
              href="/admin/lgpd"
              className="flex items-center gap-3 rounded px-3 py-2 font-label text-label-md text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface"
            >
              LGPD
            </Link>
            <Link
              href="/admin/auditoria"
              className="flex items-center gap-3 rounded px-3 py-2 font-label text-label-md text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface"
            >
              Auditoria
            </Link>
            <Link
              href="/admin/saude"
              className="flex items-center gap-3 rounded px-3 py-2 font-label text-label-md text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface"
            >
              Saúde
            </Link>
          </nav>
        </div>
        <div className="border-t border-dark-outline-variant pt-4">
          <Link
            href="/admin/feature-flags"
            className="flex items-center gap-3 rounded px-3 py-2 font-label text-label-md text-dark-on-surface-variant hover:bg-dark-surface-container hover:text-dark-on-surface"
          >
            Feature flags
          </Link>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex-1 p-gutter-xl">{children}</main>
      </div>
    </div>
  );
}