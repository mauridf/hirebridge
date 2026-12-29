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
import { useAuth } from "@/components/providers/auth-provider";
import {
  createJob,
  seniorityLabel,
  educationLevelLabel,
  workModelLabel,
  workPeriodLabel,
  contractTypeLabel,
} from "@/lib/company-api";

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
const CONTRACT_TYPES = ["clt", "pj", "internship", "apprentice", "temporary", "freelance", "cooperative"];
const BENEFIT_OPTIONS = ["Vale-refeição", "Plano de saúde", "Home office", "Auxílio creche"];

const selectClass =
  "rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none";

function parseMoneyToCents(value: string): number | undefined {
  const clean = value.trim().replace(/\./g, "").replace(",", ".");
  if (!clean) return undefined;
  const n = Number(clean);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Math.round(n * 100);
}

export default function NovaVagaPage() {
  const params = useParams<{ companyId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [step, setStep] = React.useState(0);
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [area, setArea] = React.useState("");
  const [seniority, setSeniority] = React.useState("pleno");
  const [educationLevel, setEducationLevel] = React.useState("superior");
  const [workModel, setWorkModel] = React.useState("hybrid");
  const [workPeriod, setWorkPeriod] = React.useState("full_time");
  const [contractType, setContractType] = React.useState("clt");
  const [salaryMin, setSalaryMin] = React.useState("");
  const [salaryMax, setSalaryMax] = React.useState("");
  const [salaryVisible, setSalaryVisible] = React.useState(true);
  const [vacancies, setVacancies] = React.useState("1");
  const [isPcd, setIsPcd] = React.useState(false);
  const [description, setDescription] = React.useState("");
  const [responsibilities, setResponsibilities] = React.useState("");
  const [requirements, setRequirements] = React.useState("");
  const [skills, setSkills] = React.useState<string[]>([]);
  const [newSkill, setNewSkill] = React.useState("");
  const [benefits, setBenefits] = React.useState<string[]>([]);
  const [contactName, setContactName] = React.useState("");
  const [contactEmail, setContactEmail] = React.useState("");
  const [contactPhone, setContactPhone] = React.useState("");
  const [stepError, setStepError] = React.useState<string | null>(null);

  // Pré-preenche o contato com os dados do usuário logado (editável).
  React.useEffect(() => {
    if (!user) return;
    queueMicrotask(() => {
      setContactName((prev) => prev || user.fullName || "");
      setContactEmail((prev) => prev || user.email || "");
    });
  }, [user]);

  function addSkill() {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill("");
    }
  }

  function toggleBenefit(b: string) {
    setBenefits((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
  }

  function validateStep(current: number): string | null {
    if (current === 0 && !title.trim()) return "Informe o título da vaga.";
    return null;
  }

  function goNext() {
    const err = validateStep(step);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setStep(0);
      setStepError("Informe o título da vaga.");
      toast.error("Informe o título da vaga.");
      return;
    }
    if (!contactEmail.trim()) {
      setStep(STEPS.length - 1);
      setStepError("Informe o e-mail de contato.");
      toast.error("Informe o e-mail de contato.");
      return;
    }
    const minCents = parseMoneyToCents(salaryMin);
    const maxCents = parseMoneyToCents(salaryMax);
    if (minCents !== undefined && maxCents !== undefined && maxCents < minCents) {
      setStep(1);
      toast.error("O salário máximo deve ser maior ou igual ao mínimo.");
      return;
    }
    setStepError(null);
    setSaving(true);
    try {
      const job = await createJob(params.companyId, {
        title: title.trim(),
        area: area.trim() || undefined,
        seniority,
        educationLevel,
        workModel,
        workPeriod,
        contractType,
        // Rascunho: se a descrição ainda não foi preenchida, usa o título como texto inicial.
        description: description.trim() || title.trim(),
        responsibilities: responsibilities.trim() || undefined,
        requirements: requirements.trim() || undefined,
        salaryMinCents: minCents,
        salaryMaxCents: maxCents,
        salaryVisible,
        vacanciesCount: Number(vacancies) || 1,
        isPcd,
        contactName: contactName.trim() || user?.fullName || "Responsável",
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim() || undefined,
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
          <ol className="grid grid-cols-2 gap-gutter-md sm:grid-cols-4">
            {STEPS.map((s, i) => {
              const done = i < step;
              const current = i === step;
              return (
                <li key={s.label} className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setStepError(null);
                      setStep(i);
                    }}
                    className="flex items-center gap-2.5 text-left"
                    aria-current={current ? "step" : undefined}
                  >
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-label text-label-sm ${
                      done ? "bg-success-bg text-light-on-surface" :
                      current ? "bg-light-primary text-light-on-primary" :
                      "bg-light-surface-container-high text-light-on-surface"
                    }`}>
                      {done ? <Check className="h-4 w-4" /> : i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-label text-label-sm text-light-on-surface-variant">Passo {i + 1}</span>
                      <span className={`block font-label text-label-md ${current ? "text-navy-900" : "text-light-on-surface"}`}>{s.label}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Formulário */}
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
          {stepError && (
            <p role="alert" className="rounded border border-danger bg-danger-bg px-3 py-2 font-body text-body-sm text-light-on-surface">
              {stepError}
            </p>
          )}

          {step === 0 && (
            <>
              <h3 className="border-b border-light-outline-variant pb-4 font-headline text-headline-md text-navy-900">Dados da vaga</h3>
              <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="title">Título da vaga *</Label>
                  <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Desenvolvedor(a) Backend .NET" required />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="area">Área</Label>
                  <Input id="area" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Ex.: Engenharia" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="seniority">Senioridade *</Label>
                  <select id="seniority" value={seniority} onChange={(e) => setSeniority(e.target.value)} className={selectClass}>
                    {SENIORITIES.map((s) => <option key={s} value={s}>{seniorityLabel(s)}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="education">Escolaridade *</Label>
                  <select id="education" value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)} className={selectClass}>
                    {EDUCATION_LEVELS.map((e) => <option key={e} value={e}>{educationLevelLabel(e)}</option>)}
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
                  <select id="workModel" value={workModel} onChange={(e) => setWorkModel(e.target.value)} className={selectClass}>
                    {WORK_MODELS.map((m) => <option key={m} value={m}>{workModelLabel(m)}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="workPeriod">Período *</Label>
                  <select id="workPeriod" value={workPeriod} onChange={(e) => setWorkPeriod(e.target.value)} className={selectClass}>
                    {WORK_PERIODS.map((p) => <option key={p} value={p}>{workPeriodLabel(p)}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="contractType">Contrato *</Label>
                  <select id="contractType" value={contractType} onChange={(e) => setContractType(e.target.value)} className={selectClass}>
                    {CONTRACT_TYPES.map((c) => <option key={c} value={c}>{contractTypeLabel(c)}</option>)}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="vacancies">Nº de vagas</Label>
                  <Input id="vacancies" type="number" min="1" value={vacancies} onChange={(e) => setVacancies(e.target.value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="salaryMin">Salário mínimo (R$)</Label>
                  <Input id="salaryMin" inputMode="decimal" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} placeholder="Ex.: 5000" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="salaryMax">Salário máximo (R$)</Label>
                  <Input id="salaryMax" inputMode="decimal" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} placeholder="Ex.: 9000" />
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
                <Textarea id="description" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descreva o contexto da vaga, o time e os desafios..." />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="responsibilities">Responsabilidades</Label>
                <Textarea id="responsibilities" rows={4} value={responsibilities} onChange={(e) => setResponsibilities(e.target.value)} placeholder="Principais atividades e entregas esperadas..." />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="requirements">Requisitos</Label>
                <Textarea id="requirements" rows={4} value={requirements} onChange={(e) => setRequirements(e.target.value)} placeholder="Requisitos obrigatórios e desejáveis..." />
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
                  <Input aria-label="Nova skill" value={newSkill} onChange={(e) => setNewSkill(e.target.value)} placeholder="Adicionar skill..." onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }} />
                  <Button type="button" variant="outline" onClick={addSkill}><Plus className="h-4 w-4" /> Adicionar</Button>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Label>Benefícios</Label>
                <div className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-4">
                  {BENEFIT_OPTIONS.map((b) => (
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

          <footer className="flex flex-wrap items-center justify-between gap-gutter-md border-t border-light-outline-variant pt-4">
            <Button type="button" variant="ghost" onClick={() => step > 0 ? setStep(step - 1) : router.push(`/empresa/${params.companyId}/vagas`)}>
              Voltar
            </Button>
            <div className="flex items-center gap-gutter-sm">
              {step < STEPS.length - 1 && (
                <Button type="button" variant="outline" onClick={goNext}>
                  Continuar <ArrowRight className="h-4 w-4" />
                </Button>
              )}
              <Button type="submit" disabled={saving}>
                {saving ? "Salvando..." : "Salvar vaga"}
              </Button>
            </div>
          </footer>
        </form>
      </div>
    </CompanyLayout>
  );
}
