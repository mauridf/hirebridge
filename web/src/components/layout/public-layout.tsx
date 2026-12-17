import Link from "next/link";
import { cn } from "@/lib/utils";

interface PublicLayoutProps {
  children: React.ReactNode;
  className?: string;
}

export function PublicLayout({ children, className }: PublicLayoutProps) {
  return (
    <div className={cn("flex min-h-screen flex-col bg-sand-50", className)}>
      <header className="border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <svg
              width="32"
              height="24"
              viewBox="0 0 32 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M3 20C3 10.611 8.82 3 16 3C23.18 3 29 10.611 29 20"
                stroke="#00A6A6"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <path
                d="M9 20C9 14.477 12.134 10 16 10C19.866 10 23 14.477 23 20"
                stroke="#0B1B33"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
            <span className="font-headline text-headline-sm text-navy-900">
              HireBridge
            </span>
          </Link>
          <nav className="flex items-center gap-4">
            <Link
              href="/vagas"
              className="font-label text-label-md text-ink-500 transition-colors duration-state-change hover:text-navy-900"
            >
              Vagas
            </Link>
            <Link
              href="/entrar"
              className="font-label text-label-md text-ink-500 transition-colors duration-state-change hover:text-navy-900"
            >
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="inline-flex items-center justify-center rounded bg-light-primary px-4 py-2 font-label text-label-lg text-light-on-primary transition-colors duration-state-change hover:bg-bridge-600"
            >
              Criar conta
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-light-outline-variant bg-light-surface">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 font-body text-body-sm text-ink-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} HireBridge by Sunkanmi Solutions.</p>
          <div className="flex gap-4">
            <Link href="/legal/privacidade" className="hover:text-navy-900">
              Privacidade
            </Link>
            <Link href="/legal/termos" className="hover:text-navy-900">
              Termos
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}