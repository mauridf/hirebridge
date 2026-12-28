"use client";

import * as React from "react";
import { CompanyLayout } from "@/components/company/company-layout";
import { ComingSoonCard } from "@/components/company/placeholders/coming-soon-card";

export default function LocaisPage() {
  return (
    <CompanyLayout title="Locais">
      <div className="mx-auto flex w-full max-w-200 flex-col gap-gutter-lg">
        <ComingSoonCard
          title="Locais (endereços e unidades)"
          description="A tela de gestão de locais/unidades da empresa (endereços, geocoding e mapa) está em desenvolvimento. Enquanto isso, você pode cadastrar o endereço principal em Configurações → Dados da empresa."
          eta="Fase 3"
        />
      </div>
    </CompanyLayout>
  );
}