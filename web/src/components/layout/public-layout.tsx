import Link from "next/link";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

interface PublicLayoutProps {
  children: React.ReactNode;
  className?: string;
}

const NAV_LINKS: { href: string; label: string; className?: string }[] = [
  { href: "/vagas", label: "Vagas" },
  { href: "/#empresas", label: "Para empresas" },
  { href: "/#candidatos", label: "Para candidatos", className: "hidden lg:inline" },
  { href: "/planos", label: "Planos" },
  { href: "/ajuda", label: "Ajuda" },
];

export function PublicLayout({ children, className }: PublicLayoutProps) {
  return (
    <div className={cn("flex min-h-screen flex-col bg-light-surface", className)}>
      <header className="sticky top-0 z-30 border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto flex h-16 max-w-300 items-center justify-between gap-gutter-md px-gutter-md sm:px-gutter-lg">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
            aria-label="HireBridge — página inicial"
          >
            <svg width="32" height="24" viewBox="0 0 32 24" fill="none" aria-hidden="true">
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
            <span className="font-headline text-headline-sm text-navy-900">HireBridge</span>
          </Link>

          <nav
            aria-label="Navegação principal"
            className="hidden items-center gap-gutter-md md:flex lg:gap-gutter-lg"
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded font-label text-label-lg text-light-on-surface-variant transition-colors hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500",
                  link.className
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-gutter-sm">
            <Link
              href="/entrar"
              className="inline-flex items-center justify-center rounded px-3 py-2 font-label text-label-lg text-light-on-surface-variant transition-colors hover:bg-light-surface-container hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500 sm:px-4"
            >
              Entrar
            </Link>
            <Link
              href="/cadastro/candidato"
              className={cn(buttonVariants({ size: "default" }), "hidden sm:inline-flex")}
            >
              Criar conta grátis
            </Link>
            <Link
              href="/cadastro/candidato"
              className={cn(buttonVariants({ size: "default" }), "sm:hidden")}
              aria-label="Criar conta grátis"
            >
              Cadastrar
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-dark-outline-variant bg-navy-900 py-gutter-xl text-dark-on-surface-variant">
        <div className="mx-auto flex max-w-300 flex-col gap-gutter-md px-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-headline text-title-lg text-dark-on-surface">HireBridge</span>
              <span className="font-body text-body-sm">
                by Sunkanmi Solutions · LGPD by design
              </span>
            </div>
            <nav
              aria-label="Links institucionais"
              className="flex flex-wrap items-center gap-x-gutter-lg gap-y-2 font-body text-body-sm"
            >
              <Link href="/legal/privacidade" className="rounded hover:text-dark-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500">
                Privacidade
              </Link>
              <Link href="/legal/termos" className="rounded hover:text-dark-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500">
                Termos de uso
              </Link>
              <Link href="/ajuda" className="rounded hover:text-dark-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500">
                Ajuda
              </Link>
              <Link href="/contato" className="rounded hover:text-dark-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500">
                Contato
              </Link>
            </nav>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-gutter-lg gap-y-2 border-t border-dark-outline-variant pt-gutter-md font-body text-body-sm">
            <span>
              Onde talento e oportunidade se encontram — para candidatos e para empresas.
            </span>
            <div className="flex flex-wrap items-center gap-x-gutter-lg gap-y-2">
              <Link href="/cadastro/candidato" className="rounded hover:text-dark-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500">
                Sou candidato
              </Link>
              <Link href="/cadastro/empresa" className="rounded hover:text-dark-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500">
                Sou empresa
              </Link>
              <Link href="/planos" className="rounded hover:text-dark-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500">
                Planos
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
