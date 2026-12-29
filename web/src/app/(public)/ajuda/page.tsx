import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout/public-layout";
import { AjudaClient } from "./ajuda-client";

export const metadata: Metadata = {
  title: "Ajuda e FAQ",
  description:
    "Central de Ajuda do HireBridge: tire dúvidas sobre currículos com IA, análise ATS, processos seletivos, planos, cobrança via Asaas e privacidade pela LGPD.",
};

export default function AjudaPage() {
  return (
    <PublicLayout>
      <AjudaClient />
    </PublicLayout>
  );
}
