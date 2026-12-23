"use client";

import * as React from "react";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  requestAnalyticsExport,
  exportReportTypeLabel,
} from "@/lib/company-api";

interface ExportFormProps {
  companyId: string;
  onCreated: () => void;
}

const REPORT_TYPES = ["funnel", "sla", "sources", "offers", "lgpd"] as const;
const PERIODS = [
  { value: "30d", label: "Últimos 30 dias" },
  { value: "90d", label: "Últimos 90 dias" },
  { value: "year", label: "Ano de 2026" },
];
const FORMATS = [
  { value: "xlsx", label: "XLSX (Excel)" },
  { value: "csv", label: "CSV (UTF-8)" },
  { value: "pdf", label: "PDF Executivo" },
];

export function ExportForm({ companyId, onCreated }: ExportFormProps) {
  const [type, setType] = React.useState<string>("funnel");
  const [period, setPeriod] = React.useState<string>("30d");
  const [format, setFormat] = React.useState<"xlsx" | "csv" | "pdf">("xlsx");
  const [saving, setSaving] = React.useState(false);

  function rangeFor(periodKey: string): { from: string; to: string } {
    const now = new Date();
    const to = now.toISOString().slice(0, 10);
    if (periodKey === "year") {
      return { from: `${now.getFullYear()}-01-01`, to };
    }
    const days = periodKey === "30d" ? 30 : 90;
    const from = new Date(now.getTime() - days * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    return { from, to };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { from, to } = rangeFor(period);
      await requestAnalyticsExport(companyId, {
        type,
        periodFrom: from,
        periodTo: to,
        format,
      });
      toast.success("Exportação solicitada. Você será notificado quando estiver pronta.");
      onCreated();
    } catch {
      toast.error("Não foi possível solicitar a exportação.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
      <div>
        <h2 className="font-headline text-headline-sm text-navy-900">
          Exportar relatório personalizado
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Selecione o conjunto de dados, período e formato para download imediato ou envio por e-mail.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="flex flex-col gap-1.5 md:col-span-4">
          <Label htmlFor="rel-tipo">Tipo de relatório</Label>
          <select
            id="rel-tipo"
            value={type}
            onChange={(e) => setType(e.target.value)}
            disabled={saving}
            className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
          >
            {REPORT_TYPES.map((t) => (
              <option key={t} value={t}>{exportReportTypeLabel(t)}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 md:col-span-3">
          <Label htmlFor="rel-periodo">Período</Label>
          <select
            id="rel-periodo"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            disabled={saving}
            className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
          >
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 md:col-span-2">
          <Label htmlFor="rel-formato">Formato</Label>
          <select
            id="rel-formato"
            value={format}
            onChange={(e) => setFormat(e.target.value as "xlsx" | "csv" | "pdf")}
            disabled={saving}
            className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
          >
            {FORMATS.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </div>

        <div className="flex items-end md:col-span-3">
          <Button type="submit" className="w-full" disabled={saving}>
            <Download className="h-4 w-4" />
            {saving ? "Gerando..." : "Gerar exportação"}
          </Button>
        </div>
      </form>
    </section>
  );
}
