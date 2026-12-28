"use client";

import * as React from "react";
import { formatSalaryCents, workModelLabel, type PublicCompanyPage } from "@/lib/company-api";

interface LandingPreviewProps {
  headline: string;
  subheadline: string;
  about: string;
  benefits: string[];
  companyName: string;
  companyCityState?: string;
  jobs: PublicCompanyPage["jobs"];
  showTalentPoolAndMap: boolean;
}

export function LandingPreview({
  headline,
  subheadline,
  about,
  benefits,
  companyName,
  companyCityState,
  jobs,
  showTalentPoolAndMap,
}: LandingPreviewProps) {
  return (
    <aside className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface shadow-sm lg:col-span-6">
      <header className="flex items-center justify-between border-b border-light-outline-variant bg-light-surface-container-low px-4 py-2.5">
        <span className="font-label text-label-sm text-light-on-surface-variant">
          Preview ao vivo (Desktop)
        </span>
        <span className="font-mono text-mono-md text-light-on-surface-variant">
          /e/{companyName.toLowerCase().replace(/\s+/g, "-")}
        </span>
      </header>

      <div className="flex flex-col gap-5 bg-light-surface-container-low p-6">
        {/* Hero */}
        <div className="flex flex-col gap-3 rounded-md bg-navy-900 p-6 text-dark-on-surface">
          <span className="font-label text-label-sm text-dark-primary">
            {companyName}
            {companyCityState ? ` · ${companyCityState}` : ""}
          </span>
          <h3 className="font-headline text-headline-md text-dark-on-surface">
            {headline || "Título principal da sua landing"}
          </h3>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            {subheadline || "Subtítulo que aparece abaixo do título."}
          </p>
          <div className="pt-1">
            <span className="inline-block rounded bg-bridge-500 px-4 py-2 font-label text-label-md text-navy-900">
              Ver {jobs.length} {jobs.length === 1 ? "vaga aberta" : "vagas abertas"}
            </span>
          </div>
        </div>

        {/* Sobre */}
        <div className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-5">
          <h4 className="font-title text-title-md text-navy-900">
            Sobre a {companyName}
          </h4>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {about || "Texto sobre a empresa aparece aqui."}
          </p>
        </div>

        {/* Benefícios */}
        {benefits.length > 0 && (
          <div className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-5">
            <h4 className="font-title text-title-md text-navy-900">
              Benefícios
            </h4>
            <div className="flex flex-wrap gap-2">
              {benefits.map((b) => (
                <span
                  key={b}
                  className="rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm text-light-on-primary-container"
                >
                  {b}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Vagas */}
        <div className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-5">
          <h4 className="font-title text-title-md text-navy-900">
            Vagas abertas ({jobs.length})
          </h4>
          {jobs.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Nenhuma vaga publicada ainda.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {jobs.slice(0, 3).map((j) => (
                <div
                  key={j.id}
                  className="flex items-center justify-between rounded border border-light-outline-variant p-3"
                >
                  <div>
                    <p className="font-label text-label-md text-navy-900">
                      {j.title}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {workModelLabel(j.workModel)}
                      {j.location?.city && ` · ${j.location.city}`}
                      {j.salary?.visible && j.salary.minCents && j.salary.maxCents
                        ? ` · ${formatSalaryCents(j.salary.minCents)}–${formatSalaryCents(j.salary.maxCents)}`
                        : ""}
                    </p>
                  </div>
                  <span className="font-label text-label-sm text-bridge-700">
                    Ver vaga
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Banco de talentos & Mapa */}
        {showTalentPoolAndMap && (
          <div className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-5">
            <h4 className="font-title text-title-md text-navy-900">
              Banco de talentos & Mapa
            </h4>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {companyCityState
                ? `Localização: ${companyCityState}`
                : "Localização da empresa aparece aqui."}
            </p>
            <div className="flex h-24 items-center justify-center rounded bg-light-surface-container text-light-on-surface-variant">
              <span className="font-label text-label-sm">Mapa (preview)</span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
