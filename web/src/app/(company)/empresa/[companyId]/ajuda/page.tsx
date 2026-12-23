"use client";

import * as React from "react";
import { CompanyLayout } from "@/components/company/company-layout";
import { buttonVariants } from "@/components/ui/button";
import { Mail, BookOpen, MessageCircle } from "lucide-react";

export default function AjudaPage() {
  return (
    <CompanyLayout title="Ajuda e suporte">
      <div className="mx-auto flex w-full max-w-200 flex-col gap-gutter-lg">
        <section className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
          <div className="flex flex-col gap-2">
            <h2 className="font-headline text-headline-md text-navy-900">
              Central de ajuda
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Estamos preparando uma central de ajuda completa com guias, tutoriais em vídeo e
              perguntas frequentes. Enquanto isso, você pode falar com o nosso suporte por e-mail.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-3">
            <div className="flex flex-col gap-2 rounded border border-light-outline-variant bg-light-surface-container-low p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-light-primary-container text-light-on-primary-container">
                <Mail className="h-5 w-5" />
              </div>
              <h3 className="font-label text-label-lg text-navy-900">E-mail</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Resposta em até 24h úteis (Growth) ou 4h úteis (Scale).
              </p>
              <a
                href="mailto:suporte@hirebridge.com.br"
                className="font-label text-label-md text-bridge-700 hover:underline"
              >
                suporte@hirebridge.com.br
              </a>
            </div>

            <div className="flex flex-col gap-2 rounded border border-light-outline-variant bg-light-surface-container-low p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-light-surface-container text-navy-900">
                <BookOpen className="h-5 w-5" />
              </div>
              <h3 className="font-label text-label-lg text-navy-900">Documentação</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Guias de uso e referência da API.
              </p>
              <span className="font-label text-label-md text-light-on-surface-variant">
                Em breve
              </span>
            </div>

            <div className="flex flex-col gap-2 rounded border border-light-outline-variant bg-light-surface-container-low p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-light-surface-container text-navy-900">
                <MessageCircle className="h-5 w-5" />
              </div>
              <h3 className="font-label text-label-lg text-navy-900">Chat ao vivo</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Atendimento em tempo real com o time de suporte.
              </p>
              <span className="font-label text-label-md text-light-on-surface-variant">
                Fase 2
              </span>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <a href="mailto:suporte@hirebridge.com.br" className={buttonVariants()}>
              Falar com suporte
            </a>
          </div>
        </section>
      </div>
    </CompanyLayout>
  );
}
