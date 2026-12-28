"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { CompanyLayout } from "@/components/company/company-layout";
import { ComingSoonCard } from "@/components/company/placeholders/coming-soon-card";

export default function CandidatosDaVagaPage() {
  const params = useParams<{ jobId: string }>();
  return (
    <CompanyLayout title="Candidatos da vaga">
      <div className="mx-auto flex w-full max-w-200 flex-col gap-gutter-lg">
        <ComingSoonCard
          title="Candidatos da vaga"
          description={`A tela de candidatos da vaga ${params.jobId} (lista ranqueada por match, filtros e ações em lote) está em desenvolvimento. Enquanto isso, use o pipeline da vaga em Vagas → Pipeline.`}
          eta="Fase 3"
        />
      </div>
    </CompanyLayout>
  );
}