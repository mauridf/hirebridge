import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Home, Search } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Página não encontrada",
  description:
    "O endereço acessado pode ter sido movido, removido ou estar temporariamente indisponível. Busque vagas abertas ou volte para a página inicial do HireBridge.",
};

export default function NotFound() {
  return (
    <PublicLayout>
      <div className="flex min-h-[60vh] items-center justify-center bg-light-surface-container-low px-gutter-lg py-section">
        <section
          aria-labelledby="not-found-title"
          className="flex w-full max-w-xl flex-col items-center gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl text-center shadow-sm"
        >
          <span className="inline-flex rounded-full bg-light-primary-container px-3.5 py-1 font-mono text-mono-md tabular-nums text-light-on-primary-container">
            ERRO 404
          </span>
          <h1
            id="not-found-title"
            className="text-balance font-display text-display-md text-navy-900"
          >
            Página não encontrada
          </h1>
          <p className="text-balance font-body text-body-lg text-light-on-surface-variant">
            O endereço acessado pode ter sido movido, removido ou estar temporariamente
            indisponível.
          </p>

          <form
            action="/vagas"
            method="get"
            role="search"
            aria-label="Buscar vagas abertas"
            className="flex w-full flex-col items-stretch gap-2 pt-2 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant"
                aria-hidden="true"
              />
              <input
                type="search"
                name="q"
                aria-label="Buscar vagas no HireBridge"
                placeholder="Buscar vagas abertas (ex.: .NET, Produto, Dados)..."
                className="w-full rounded border border-light-outline bg-light-surface py-2.5 pl-10 pr-4 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-bridge-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 items-center justify-center rounded bg-navy-900 px-5 font-label text-label-lg text-dark-on-surface transition-colors hover:bg-navy-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
            >
              Buscar
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className={cn(buttonVariants({ size: "lg" }), "h-11 gap-2 px-5 text-label-lg")}
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Voltar para a Home
            </Link>
            <Link
              href="/vagas"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-11 gap-2 px-5 text-label-lg"
              )}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Explorar vagas
            </Link>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
