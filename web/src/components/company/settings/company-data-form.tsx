"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  updateCompany,
  type CompanyDetail,
  type UpdateCompanyData,
} from "@/lib/company-api";

interface CompanyDataFormProps {
  company: CompanyDetail;
  onSaved: (updated: CompanyDetail) => void;
}

const SEGMENTS = [
  "Tecnologia e SaaS",
  "Fintech e Serviços Financeiros",
  "E-commerce e Varejo",
  "Saúde e Healthtech",
  "Educação",
  "Indústria",
  "Serviços",
];

const SIZES = [
  "1 a 50 colaboradores",
  "51 a 200 colaboradores",
  "201 a 500 colaboradores",
  "Mais de 500 colaboradores",
];

export function CompanyDataForm({ company, onSaved }: CompanyDataFormProps) {
  const [legalName, setLegalName] = React.useState(company.legalName ?? "");
  const [tradeName, setTradeName] = React.useState(company.tradeName ?? "");
  const [cnpj, setCnpj] = React.useState(company.cnpj ?? "");
  const [website, setWebsite] = React.useState(company.website ?? "");
  const [segment, setSegment] = React.useState(company.segment ?? "");
  const [size, setSize] = React.useState(company.size ?? "");
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: UpdateCompanyData = {
        legalName: legalName.trim(),
        tradeName: tradeName.trim(),
        cnpj: cnpj.trim() || undefined,
        website: website.trim() || undefined,
        segment: segment || undefined,
        size: size || undefined,
      };
      const updated = await updateCompany(company.id, payload);
      toast.success("Dados da empresa salvos.");
      onSaved(updated);
    } catch {
      toast.error("Não foi possível salvar os dados da empresa.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant pb-3">
        <div>
          <h2 className="font-headline text-headline-sm text-navy-900">
            Dados cadastrais da empresa
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Informações exibidas em propostas formais, notas fiscais e na página pública de carreiras.
          </p>
        </div>
        <Button type="submit" form="company-data-form" disabled={saving}>
          {saving ? "Salvando..." : "Salvar alterações"}
        </Button>
      </div>

      <form id="company-data-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="razao-social">Razão social</Label>
          <Input
            id="razao-social"
            value={legalName}
            onChange={(e) => setLegalName(e.target.value)}
            disabled={saving}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nome-fantasia">Nome fantasia</Label>
          <Input
            id="nome-fantasia"
            value={tradeName}
            onChange={(e) => setTradeName(e.target.value)}
            disabled={saving}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="cnpj-empresa">CNPJ</Label>
            {cnpj && (
              <span className="rounded bg-success-bg px-2 py-0.5 font-label text-label-sm text-light-on-surface">
                Validado na Receita
              </span>
            )}
          </div>
          <Input
            id="cnpj-empresa"
            value={cnpj}
            onChange={(e) => setCnpj(e.target.value)}
            disabled={saving}
            className="font-mono tabular-nums"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="dominio-empresa">Website</Label>
          <Input
            id="dominio-empresa"
            type="url"
            placeholder="https://acmetecnologia.com.br"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            disabled={saving}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="setor-empresa">Setor de atuação</Label>
          <select
            id="setor-empresa"
            value={segment}
            onChange={(e) => setSegment(e.target.value)}
            disabled={saving}
            className="w-full rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
          >
            <option value="">Selecione</option>
            {SEGMENTS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="porte-empresa">Porte da empresa</Label>
          <select
            id="porte-empresa"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            disabled={saving}
            className="w-full rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
          >
            <option value="">Selecione</option>
            {SIZES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </form>
    </section>
  );
}
