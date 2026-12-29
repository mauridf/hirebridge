"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getFiscalData,
  updateFiscalData,
  type FiscalData,
} from "@/lib/company-api";

interface FiscalDataFormProps {
  companyId: string;
}

export function FiscalDataForm({ companyId }: FiscalDataFormProps) {
  const [data, setData] = React.useState<FiscalData>({
    legalName: "",
    cnpj: "",
    financeEmail: "",
    municipalRegistration: "",
  });
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const d = await getFiscalData(companyId);
      setData(d);
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const d = await getFiscalData(companyId);
        if (active) {
          setData(d);
          setLoadError(false);
        }
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [companyId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!data.legalName.trim() || !data.cnpj.trim() || !data.financeEmail.trim()) {
      toast.error("Preencha razão social, CNPJ e e-mail do financeiro.");
      return;
    }
    setSaving(true);
    try {
      await updateFiscalData(companyId, {
        legalName: data.legalName.trim(),
        cnpj: data.cnpj.trim(),
        financeEmail: data.financeEmail.trim(),
        municipalRegistration: data.municipalRegistration?.trim() || undefined,
      });
      toast.success("Dados fiscais salvos.");
    } catch {
      toast.error("Não foi possível salvar os dados fiscais.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-7">
        <h2 className="font-title text-title-lg text-navy-900">
          Dados fiscais para emissão de NF-e
        </h2>
        <p className="font-body text-body-sm text-light-on-surface-variant">Carregando dados fiscais...</p>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="flex flex-col items-start gap-2 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-7">
        <h2 className="font-title text-title-lg text-navy-900">
          Dados fiscais para emissão de NF-e
        </h2>
        <p role="alert" className="font-body text-body-sm text-danger">
          Não foi possível carregar os dados fiscais.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
          Tentar novamente
        </Button>
      </section>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:col-span-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-title text-title-lg text-navy-900">
          Dados fiscais para emissão de NF-e
        </h2>
        <span className="font-body text-body-sm text-light-on-surface-variant">
          Emitida automaticamente após compensação
        </span>
      </div>

      <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nfe-razao">Razão social *</Label>
          <Input
            id="nfe-razao"
            value={data.legalName}
            onChange={(e) => setData({ ...data, legalName: e.target.value })}
            required
            disabled={saving}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nfe-cnpj">CNPJ *</Label>
          <Input
            id="nfe-cnpj"
            value={data.cnpj}
            onChange={(e) => setData({ ...data, cnpj: e.target.value })}
            required
            disabled={saving}
            className="font-mono tabular-nums"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nfe-email">E-mail do financeiro *</Label>
          <Input
            id="nfe-email"
            type="email"
            value={data.financeEmail}
            onChange={(e) => setData({ ...data, financeEmail: e.target.value })}
            required
            disabled={saving}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nfe-im">Inscrição Municipal</Label>
          <Input
            id="nfe-im"
            value={data.municipalRegistration ?? ""}
            onChange={(e) =>
              setData({ ...data, municipalRegistration: e.target.value })
            }
            disabled={saving}
            className="font-mono tabular-nums"
          />
        </div>
      </div>

      <div className="flex justify-end pt-1">
        <Button type="submit" disabled={saving}>
          {saving ? "Salvando..." : "Salvar dados fiscais"}
        </Button>
      </div>
    </form>
  );
}
