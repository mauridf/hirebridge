"use client";

import * as React from "react";
import { CompanyLayout } from "@/components/company/company-layout";
import { ComingSoonCard } from "@/components/company/placeholders/coming-soon-card";

export default function PerfilEmpresaPage() {
  return (
    <CompanyLayout title="Perfil da empresa">
      <div className="mx-auto flex w-full max-w-200 flex-col gap-gutter-lg">
        <ComingSoonCard
          title="Perfil da empresa"
          description="A tela de perfil da empresa (dados cadastrais, logo, endereço e redes sociais) está em desenvolvimento. Enquanto isso, você pode atualizar os dados cadastrais em Configurações → Dados da empresa."
          eta="Fase 3"
        />
      </div>
    </CompanyLayout>
  );
}