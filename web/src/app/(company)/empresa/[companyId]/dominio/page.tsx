"use client";

import * as React from "react";
import { CompanyLayout } from "@/components/company/company-layout";
import { ComingSoonCard } from "@/components/company/placeholders/coming-soon-card";

export default function DominioProprioPage() {
  return (
    <CompanyLayout title="Domínio próprio">
      <div className="mx-auto flex w-full max-w-200 flex-col gap-gutter-lg">
        <ComingSoonCard
          title="Domínio próprio"
          description="A configuração de domínio próprio para a landing page (CNAME, verificação de DNS e certificado SSL) está em desenvolvimento. Enquanto isso, a landing page fica disponível em hirebridge.com.br/empresas/{slug}."
          eta="Plano Scale"
        />
      </div>
    </CompanyLayout>
  );
}