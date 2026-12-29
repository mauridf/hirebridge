"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function PublicProfileError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <PublicLayout>
      <div className="flex items-center justify-center bg-light-surface-container-low px-gutter-lg py-section">
        <div
          role="alert"
          className="flex w-full max-w-lg flex-col items-center gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl text-center"
        >
          <AlertCircle className="h-8 w-8 text-danger" aria-hidden="true" />
          <h1 className="font-headline text-headline-md text-navy-900">
            Não foi possível carregar este perfil
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Tivemos um problema temporário ao buscar o perfil público. Tente novamente em
            instantes.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className={cn(buttonVariants({ size: "lg" }), "h-10 gap-2 px-4")}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Tentar novamente
            </button>
            <Link
              href="/vagas"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-10 px-4"
              )}
            >
              Ver vagas
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
