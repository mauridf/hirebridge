"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Plus, X } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { createJob } from "@/lib/company-api";

const STEPS = [
  { label: "Dados" },
  { label: "Modelo" },
  { label: "Conteúdo" },
  { label: "Processo" },
];

const SENIORITIES = ["estagio", "junior", "pleno", "senior", "especialista", "lideranca"];
const EDUCATION_LEVELS = ["fundamental", "medio", "tecnico", "superior_incompleto", "superior", "pos", "mestrado", "doutorado"];
const WORK_MODELS = ["onsite", "hybrid", "remote"];
const WORK_PERIODS = ["full_time", "part_time", "night", "shift", "flexible", "rota"];
const CONTRACT_TYPES = ["clt", "pj", "internship", "apprentice", "temporary", "freelance"];

export default function NovaVagaPage() {
  const params = useParams<{ companyId: string }>();
  const router = useRouter();
  const [step, setStep] = React.useState(0);
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState("Desenvolvedor Backend .NET");
  const [area, setArea] = React.useState("Engenharia");
  const [seniority, setSeniority] = React.useState("pleno");
  const [educationLevel, setEducationLevel] = React.useState("superior");
  const [workModel, setWorkModel] = React.useState("hybrid");
  const [workPeriod, setWorkPeriod] = React.useState("full_time");
  const [contractType, setContractType] = React.useState("clt");
  const [salaryMin, setSalaryMin] = React.useState("8000");
  const [salaryMax, setSalaryMax] = React.useState("12000");
  const [salaryVisible, setSalaryVisible] = React.useState(true);
  const [vacancies, setVacancies] = React.useState("1");
  const [isPcd, setIsPcd] = React.useState(false);
  const [description, setDescription] = React.useState("Buscamos uma pessoa desenvolvedora Backend .NET para atuar na evolução da nossa plataforma SaaS de pagamentos e conciliação financeira, trabalhando junto ao time de Produto e Engenharia.");
  const [responsibilities, setResponsibilities] = React.useState("• Projetar e manter APIs REST em C# / .NET com foco em performance e segurança.\n• Modelar consultas e migrações em SQL Server e PostgreSQL.\n• Participar de revisões de código, testes automatizados e observabilidade.");
  const [requirements, setRequirements] = React.useState("• Experiência sólida com C# e .NET (3+ anos).\n• Domínio de SQL Server e bancos relacionais.\n• Inglês intermediário para leitura técnica.");
  const [skills, setSkills] = React.useState<string[]>(["C# / .NET", "SQL Server"]);
  const [newSkill, setNewSkill] = React.useState("");
  const [benefits, setBenefits] = React.useState<string[]>(["Vale-refeição", "Plano de saúde", "Home office"]);
  const [contactName, setContactName] = React.useState("Carlos Pereira");
  const [contactEmail, setContactEmail] = React.useState("carlos@acme.com.br");
  const [contactPhone, setContactPhone] = React.useState("");

  function addSkill() {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill("");
    }
  }

  function toggleBenefit(b: string) {
    setBenefits((prev) => prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    setSaving(true);
    try {
      const job = await createJob(params.companyId, {
        title,
        area,
        seniority,
        educationLevel,
        workModel,
        workPeriod,
        contractType,
        description,
        responsibilities,
        requirements,
        salaryMinCents: salaryMin ? Number(salaryMin) * 100 : undefined,
        salaryMaxCents: salaryMax ? Number(salaryMax) * 100 : undefined,
        salaryVisible,
        vacanciesCount: Number(vacancies) || 1,
        isPcd,
        contactName,
        contactEmail,
        contactPhone: contactPhone || undefined,
      });
      toast.success("Vaga criada como rascunho.");
      router.push(`/empresa/${params.companyId}/vagas/${job.id}/preview`);
    } catch {
      toast.error("Não foi possível criar a vaga.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <CompanyLayout title="Nova vaga">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-gutter-lg">
        <div className="flex items-center gap-2">
          <Link href={`/empresa/${params.companyId}/vagas`} className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
            <ArrowLeft className="h-4 w-4" /> Vagas
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h2 className="font-headline text-title-lg text-navy-900">Nova vaga</h2>
        </div>

        {/* Stepper */}
        <nav aria-label="Etapas de criação da vaga" className="rounded-md border border-light-outline-variant bg-light-surface p-4">
          <ol className="grid grid-cols-4 gap-gutter-md">
            {STEPS.map((s, i) => {
              const done = i < step;
              const current = i === step;
              return (
                <li key={s.label} className="flex items-center gap-2.5">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-label text-label-sm ${
                    done ? "bg-success-bg text-light-on-surface" :
                    current ? "bg-light-primary text-light-on-primary" :
                    "bg-light-surface-container-high text-light-on-surface"
                  }`}>
                    {done ? <Check className="h-4 w-4" /> : i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-label text-label-sm text-light-on-surface-variant">Passo {i + 1}</p>
                    <p className={`font-label text-label-md ${current ? "text-navy-900" : "text-light-on-surface"}`}>{s.label}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
          {step === 0 && (
            <>
              <h3 className="border-b border-light-outline-variant pb-4 font-headline text-headline-md text-navy-900">Dados da vaga</h3>
              <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="title">Título *</Label>
                  <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="area">Área</Label>
                  <Input id="area" value={area} onChange={(e) => setArea(e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="seniority">Senioridade *</Label>
                  <select id="seniority" value={seniority} onChange={(e) => setSeniority(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none">
                    {SENIORITIES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="education">Escolaridade *</Label>
                  <select id="education" value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none">
                    {EDUCATION_LEVELS.map((e) => <option key={e} value={e}>{e}</option>)}
                  </select>
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h3 className="border-b border-light-outline-variant pb-4 font-headline text-headline-md text-navy-900">Modelo de trabalho</h3>
              <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="workModel">Modelo *</Label>
                  <select id="workModel" value={workModel} onChange={(e) => setWorkModel(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none">
                    {WORK_MODELS.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="workPeriod">Período *</Label>
                  <select id="workPeriod" value={workPeriod} onChange={(e) => setWorkPeriod(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none">
                    {WORK_PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="contractType">Contrato *</Label>
                  <select id="contractType" value={contractType} onChange={(e) => setContractType(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none">
                    {CONTRACT_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="vacancies">Nº de vagas</Label>
                  <Input id="vacancies" type="number" min="1" value={vacancies} onChange={(e) => setVacancies(e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="salaryMin">Salário mínimo (R$)</Label>
                  <Input id="salaryMin" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="salaryMax">Salário máximo (R$)</Label>
                  <Input id="salaryMax" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} />
                </div>
                <div className="flex items-center gap-2.5">
                  <Checkbox id="salaryVisible" checked={salaryVisible} onCheckedChange={(v) => setSalaryVisible(v === true)} />
                  <Label htmlFor="salaryVisible" className="font-body text-body-md font-normal">Exibir faixa salarial</Label>
                </div>
                <div className="flex items-center gap-2.5">
                  <Checkbox id="isPcd" checked={isPcd} onCheckedChange={(v) => setIsPcd(v === true)} />
                  <Label htmlFor="isPcd" className="font-body text-body-md font-normal">Vaga exclusiva para PcD</Label>
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h3 className="border-b border-light-outline-variant pb-4 font-headline text-headline-md text-navy-900">Conteúdo e requisitos da vaga</h3>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="description">Sobre a vaga *</Label>
                <Textarea id="description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="responsibilities">Responsabilidades</Label>
                <Textarea id="responsibilities" rows={4} value={responsibilities} onChange={(e) => setResponsibilities(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="requirements">Requisitos</Label>
                <Textarea id="requirements" rows={4} value={requirements} onChange={(e) => setRequirements(e.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Skills obrigatórias</Label>
                <div className="flex flex-wrap gap-2">
                  {skills.map((s) => (
                    <span key={s} className="inline-flex items-center gap-1.5 rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm text-light-on-primary-container">
                      {s}
                      <button type="button" onClick={() => setSkills(skills.filter((x) => x !== s))} aria-label={`Remover ${s}`}><X className="h-3.5 w-3.5" /></button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input value={newSkill} onChange={(e) => setNewSkill(e.target.value)} placeholder="Adicionar skill..." onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }} />
                  <Button type="button" variant="outline" onClick={addSkill}><Plus className="h-4 w-4" /> Adicionar</Button>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Label>Benefícios</Label>
                <div className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-4">
                  {["Vale-refeição", "Plano de saúde", "Home office", "Auxílio creche"].map((b) => (
                    <label key={b} className={`flex cursor-pointer items-center gap-2 rounded border p-2.5 ${benefits.includes(b) ? "border-bridge-500 bg-light-primary-container/40" : "border-light-outline bg-light-surface"}`}>
                      <Checkbox checked={benefits.includes(b)} onCheckedChange={() => toggleBenefit(b)} />
                      <span className="font-label text-label-sm text-light-on-surface">{b}</span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h3 className="border-b border-light-outline-variant pb-4 font-headline text-headline-md text-navy-900">Contato e processo</h3>
              <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="contactName">Responsável *</Label>
                  <Input id="contactName" value={contactName} onChange={(e) => setContactName(e.target.value)} required />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="contactEmail">E-mail *</Label>
                  <Input id="contactEmail" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} required />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="contactPhone">Telefone</Label>
                  <Input id="contactPhone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
                </div>
              </div>
            </>
          )}

          <footer className="flex items-center justify-between gap-gutter-md border-t border-light-outline-variant pt-4">
            <Button type="button" variant="ghost" onClick={() => step > 0 ? setStep(step - 1) : router.push(`/empresa/${params.companyId}/vagas`)}>
              Voltar
            </Button>
            <div className="flex items-center gap-gutter-sm">
              <Button type="button" variant="outline" onClick={() => toast.info("Rascunho salvo automaticamente.")}>
                Salvar rascunho
              </Button>
              <Button type="submit" disabled={saving}>
                {step < STEPS.length - 1 ? "Continuar" : (saving ? "Criando..." : "Criar vaga")}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </footer>
        </form>
      </div>
    </CompanyLayout>
  );
}