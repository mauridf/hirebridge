"use client";

import * as React from "react";
import Link from "next/link";
import { Construction, Mail } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

interface ComingSoonCardProps {
  title: string;
  description: string;
  eta?: string;
  supportEmail?: string;
}

export function ComingSoonCard({
  title,
  description,
  eta,
  supportEmail = "suporte@hirebridge.com.br",
}: ComingSoonCardProps) {
  return (
    <section className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-light-primary-container text-light-on-primary-container">
          <Construction className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-headline text-headline-md text-navy-900">{title}</h2>
          {eta && (
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Previsão de lançamento: {eta}
            </p>
          )}
        </div>
      </div>

      <p className="font-body text-body-md text-light-on-surface-variant">
        {description}
      </p>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <a
          href={`mailto:${supportEmail}?subject=Interesse%20em%20${encodeURIComponent(title)}`}
          className={buttonVariants()}
        >
          <Mail className="h-4 w-4" />
          Falar com suporte
        </a>
        <Link href="/empresa" className={buttonVariants({ variant: "outline" })}>
          Voltar ao início
        </Link>
      </div>
    </section>
  );
}
