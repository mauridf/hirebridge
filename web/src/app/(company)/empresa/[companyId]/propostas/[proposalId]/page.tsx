"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { CompanyLayout } from "@/components/company/company-layout";
import { ComingSoonCard } from "@/components/company/placeholders/coming-soon-card";

export default function PropostaDetalhePage() {
  const params = useParams<{ proposalId: string }>();
  return (
    <CompanyLayout title="Detalhe da proposta">
      <div className="mx-auto flex w-full max-w-200 flex-col gap-gutter-lg">
        <ComingSoonCard
          title="Detalhe da proposta"
          description={`A tela de detalhe da proposta ${params.proposalId} (status do aceite, histórico de envio, reenvio e cancelamento) está em desenvolvimento. Enquanto isso, use a lista de propostas em Propostas.`}
          eta="Fase 3"
        />
      </div>
    </CompanyLayout>
  );
}