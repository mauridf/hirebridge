import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout/public-layout";
import { PlanosClient } from "./planos-client";

export const metadata: Metadata = {
  title: "Planos e Preços",
  description:
    "Planos claros em reais para empresas e candidatos. Comece grátis no HireBridge, teste o Growth por 14 dias sem cartão e pague com PIX, boleto ou cartão via Asaas.",
};

export default function PlanosPage() {
  return (
    <PublicLayout>
      <PlanosClient />
    </PublicLayout>
  );
}
