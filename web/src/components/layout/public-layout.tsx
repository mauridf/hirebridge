import Link from "next/link";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

interface PublicLayoutProps {
  children: React.ReactNode;
  className?: string;
}

export function PublicLayout({ children, className }: PublicLayoutProps) {
  return (
    <div className={cn("flex min-h-screen flex-col bg-light-surface", className)}>
      <header className="sticky top-0 z-30 border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto flex h-16 max-w-300 items-center justify-between gap-gutter-md px-gutter-lg">
          <Link href="/" className="flex items-center gap-2.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500">
            <svg width="32" height="24" viewBox="0 0 32 24" fill="none" aria-hidden="true">
              <path d="M3 20C3 10.611 8.82 3 16 3C23.18 3 29 10.611 29 20" stroke="#00A6A6" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M9 20C9 14.477 12.134 10 16 10C19.866 10 23 14.477 23 20" stroke="#0B1B33" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <span className="font-headline text-headline-sm text-navy-900">HireBridge</span>
          </Link>

          <nav aria-label="Navegação principal" className="hidden items-center gap-gutter-lg md:flex">
            <Link href="/vagas" className="font-label text-label-lg text-light-on-surface-variant transition-colors hover:text-light-on-surface">Vagas</Link>
            <Link href="/#empresas" className="font-label text-label-lg text-light-on-surface-variant transition-colors hover:text-light-on-surface">Para empresas</Link>
            <Link href="/#candidatos" className="font-label text-label-lg text-light-on-surface-variant transition-colors hover:text-light-on-surface">Para candidatos</Link>
            <Link href="/#planos" className="font-label text-label-lg text-light-on-surface-variant transition-colors hover:text-light-on-surface">Planos</Link>
          </nav>

          <div className="flex items-center gap-gutter-sm">
            <Link href="/entrar" className="inline-flex items-center justify-center rounded px-4 py-2 font-label text-label-lg text-light-on-surface-variant transition-colors hover:bg-light-surface-container hover:text-light-on-surface">
              Entrar
            </Link>
            <Link href="/cadastro" className={buttonVariants({ size: "default" })}>Criar conta grátis</Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-dark-outline-variant bg-navy-900 py-gutter-xl text-dark-on-surface-variant">
        <div className="mx-auto flex max-w-300 flex-wrap items-center justify-between gap-gutter-md px-gutter-lg">
          <div className="flex items-center gap-3">
            <span className="font-headline text-title-lg text-dark-on-surface">HireBridge</span>
            <span className="font-body text-body-sm">by Sunkanmi Solutions · LGPD by design</span>
          </div>
          <div className="flex items-center gap-gutter-lg font-body text-body-sm">
            <Link href="/legal/privacidade" className="hover:text-dark-on-surface">Privacidade</Link>
            <Link href="/legal/termos" className="hover:text-dark-on-surface">Termos de uso</Link>
            <Link href="/ajuda" className="hover:text-dark-on-surface">Ajuda</Link>
            <Link href="/contato" className="hover:text-dark-on-surface">Contato</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}