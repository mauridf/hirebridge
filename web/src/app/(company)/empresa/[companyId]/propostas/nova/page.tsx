"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Send } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { createOffer, sendOffer } from "@/lib/company-api";

function defaultExpiry(): string {
  const d = new Date(Date.now() + 7 * 86400000);
  return d.toISOString().slice(0, 10);
}

function NovaPropostaContent() {
  const params = useParams<{ companyId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryApplicationId = searchParams.get("applicationId") ?? "";

  const [applicationId, setApplicationId] = React.useState(queryApplicationId);
  const [title, setTitle] = React.useState("");
  const [contractType, setContractType] = React.useState("clt");
  const [salary, setSalary] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [expiresAt, setExpiresAt] = React.useState(defaultExpiry);
  const [benefits, setBenefits] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent, sendAfter: boolean) {
    e.preventDefault();
    if (!applicationId.trim()) {
      toast.error("Informe a candidatura para esta proposta.");
      return;
    }
    if (!title.trim()) {
      toast.error("Informe o cargo da proposta.");
      return;
    }
    const salaryValue = Number(salary.trim().replace(/\./g, "").replace(",", "."));
    if (!Number.isFinite(salaryValue) || salaryValue <= 0) {
      toast.error("Informe uma remuneração mensal válida.");
      return;
    }
    setSaving(true);
    try {
      const offer = await createOffer(applicationId.trim(), {
        title: title.trim(),
        salaryCents: Math.round(salaryValue * 100),
        contractType,
        benefitsJson: benefits.trim()
          ? JSON.stringify(benefits.split("\n").map((l) => l.trim()).filter(Boolean))
          : undefined,
        startDate: startDate || undefined,
        expiresAt: expiresAt
          ? new Date(`${expiresAt}T23:59:59`).toISOString()
          : new Date(Date.now() + 7 * 86400000).toISOString(),
      });
      if (sendAfter) await sendOffer(offer.id);
      toast.success(sendAfter ? "Proposta enviada ao candidato." : "Rascunho salvo.");
      router.push(`/empresa/${params.companyId}/propostas/${offer.id}`);
    } catch {
      toast.error("Não foi possível salvar a proposta.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <CompanyLayout title="Nova proposta">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-gutter-lg">
        <div className="flex items-center gap-3">
          <Link href={`/empresa/${params.companyId}/propostas`} className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
            <ArrowLeft className="h-4 w-4" /> Propostas
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h2 className="font-headline text-title-lg text-navy-900">Nova proposta</h2>
        </div>

        <form onSubmit={(e) => handleSubmit(e, false)} className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
          <header className="border-b border-light-outline-variant pb-4">
            <h3 className="font-headline text-headline-md text-navy-900">Proposta formal de contratação</h3>
            <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
              Ao enviar, o candidato receberá uma notificação para aceitar ou recusar a proposta.
            </p>
          </header>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="applicationId">Candidatura (ID) *</Label>
            <Input
              id="applicationId"
              value={applicationId}
              onChange={(e) => setApplicationId(e.target.value)}
              placeholder="00000000-0000-0000-0000-000000000000"
              disabled={saving}
              className="font-mono"
            />
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Para criar uma proposta a partir do perfil do candidato, abra a candidatura no pipeline e clique em
              &ldquo;Nova proposta&rdquo;.{" "}
              <Link href={`/empresa/${params.companyId}/vagas`} className="text-bridge-700 hover:underline">
                Ir para vagas
              </Link>
            </p>
          </div>

          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="title">Cargo da proposta *</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Analista de Dados Pleno" required disabled={saving} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="contractType">Tipo de contrato</Label>
              <select
                id="contractType"
                value={contractType}
                onChange={(e) => setContractType(e.target.value)}
                disabled={saving}
                className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none"
              >
                <option value="clt">CLT</option>
                <option value="pj">PJ</option>
                <option value="internship">Estágio</option>
                <option value="apprentice">Aprendiz</option>
                <option value="temporary">Temporário</option>
                <option value="freelance">Freelancer</option>
                <option value="cooperative">Cooperativa</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="salary">Remuneração mensal (R$) *</Label>
              <Input id="salary" inputMode="decimal" value={salary} onChange={(e) => setSalary(e.target.value)} placeholder="Ex.: 6500" required disabled={saving} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="startDate">Data prevista de início</Label>
              <Input id="startDate" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} disabled={saving} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="expiresAt">Validade da proposta</Label>
              <Input id="expiresAt" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} disabled={saving} />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="benefits">Benefícios e observações (um por linha)</Label>
            <Textarea id="benefits" rows={4} value={benefits} onChange={(e) => setBenefits(e.target.value)} placeholder={"Ex.: Vale-refeição\nPlano de saúde\nHome office"} disabled={saving} />
          </div>

          <footer className="flex flex-wrap items-center justify-end gap-gutter-md border-t border-light-outline-variant pt-4">
            <Button type="button" variant="outline" onClick={(e) => handleSubmit(e, false)} disabled={saving}>
              Salvar rascunho
            </Button>
            <Button type="button" onClick={(e) => handleSubmit(e, true)} disabled={saving}>
              <Send className="h-4 w-4" /> {saving ? "Enviando..." : "Enviar proposta ao candidato"}
            </Button>
          </footer>
        </form>
      </div>
    </CompanyLayout>
  );
}

export default function NovaPropostaPage() {
  return (
    <React.Suspense fallback={null}>
      <NovaPropostaContent />
    </React.Suspense>
  );
}
