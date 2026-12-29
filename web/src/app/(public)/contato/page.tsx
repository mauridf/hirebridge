import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout/public-layout";
import { ContatoClient } from "./contato-client";

export const metadata: Metadata = {
  title: "Contato",
  description:
    "Fale com a equipe HireBridge: atendimento comercial para planos Enterprise, suporte técnico e solicitações de privacidade ao Encarregado de Dados (DPO).",
};

export default function ContatoPage() {
  return (
    <PublicLayout>
      <ContatoClient />
    </PublicLayout>
  );
}
