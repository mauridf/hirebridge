import type { Metadata } from "next";
import { PublicLayout } from "@/components/layout/public-layout";
import { VagasClient } from "./vagas-client";

export const metadata: Metadata = {
  title: "Buscar vagas",
  description:
    "Encontre vagas compatíveis com você. Filtre por modelo de trabalho, tipo de contrato, cidade e vagas afirmativas PcD no HireBridge.",
};

interface VagasPageProps {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[] }>;
}

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default async function BuscarVagasPage({ searchParams }: VagasPageProps) {
  const params = await searchParams;
  const initialQuery = firstParam(params.q).slice(0, 120);
  const parsedPage = Number.parseInt(firstParam(params.page), 10);
  const initialPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  return (
    <PublicLayout>
      <VagasClient initialQuery={initialQuery} initialPage={initialPage} />
    </PublicLayout>
  );
}
