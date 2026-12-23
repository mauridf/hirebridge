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

function NovaPropostaContent() {
  const params = useParams<{ companyId: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const applicationId = searchParams.get("applicationId") ?? "";

  const [title, setTitle] = React.useState("Desenvolvedor Backend .NET Pleno");
  const [contractType, setContractType] = React.useState("clt");
  const [salary, setSalary] = React.useState("10500");
  const [startDate, setStartDate] = React.useState("");
  const [expiresAt, setExpiresAt] = React.useState("");
  const [benefits, setBenefits] = React.useState("Vale-refeição de R$ 950/mês, plano de saúde sem coparticipação, auxílio home office de R$ 200/mês e modelo híbrido 2x por semana em São Paulo.");
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent, sendAfter: boolean) {
    e.preventDefault();
    if (!applicationId) { toast.error("Candidatura não informada."); return; }
    setSaving(true);
    try {
      const offer = await createOffer(applicationId, {
        title,
        salaryCents: Number(salary) * 100,
        contractType,
        benefitsJson: JSON.stringify(benefits.split("\n").filter(Boolean)),
        startDate: startDate || undefined,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : new Date(Date.now() + 7 * 86400000).toISOString(),
      });
      if (sendAfter) await sendOffer(offer.id);
      toast.success(sendAfter ? "Proposta enviada ao candidato." : "Rascunho salvo.");
      router.push(`/empresa/${params.companyId}/propostas`);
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
          <span className="rounded-full bg-warning-bg px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">Rascunho</span>
        </div>

        <form className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
          <header className="border-b border-light-outline-variant pb-4">
            <h3 className="font-headline text-headline-md text-navy-900">Proposta formal de contratação</h3>
            <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
              Ao enviar, o candidato receberá um e-mail para aceitar ou recusar com registro de data e IP.
            </p>
          </header>

          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="title">Cargo da proposta</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="contractType">Tipo de contrato</Label>
              <select id="contractType" value={contractType} onChange={(e) => setContractType(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none">
                <option value="clt">CLT</option>
                <option value="pj">PJ</option>
                <option value="internship">Estágio</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="salary">Remuneração mensal (R$)</Label>
              <Input id="salary" value={salary} onChange={(e) => setSalary(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="startDate">Data prevista de início</Label>
              <Input id="startDate" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="expiresAt">Validade da proposta</Label>
              <Input id="expiresAt" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="benefits">Benefícios e observações</Label>
            <Textarea id="benefits" rows={3} value={benefits} onChange={(e) => setBenefits(e.target.value)} />
          </div>

          <footer className="flex items-center justify-between gap-gutter-md border-t border-light-outline-variant pt-4">
            <Button type="button" variant="outline" onClick={(e) => handleSubmit(e, false)} disabled={saving}>
              Salvar rascunho
            </Button>
            <Button type="submit" onClick={(e) => handleSubmit(e, true)} disabled={saving}>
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