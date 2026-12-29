"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Save } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  getJob,
  updateJob,
  jobStatusLabel,
  jobStatusColor,
  type JobDetail,
} from "@/lib/company-api";

const SENIORITY_OPTIONS = [
  { value: "estagio", label: "Estágio" },
  { value: "junior", label: "Júnior" },
  { value: "pleno", label: "Pleno" },
  { value: "senior", label: "Sênior" },
  { value: "especialista", label: "Especialista" },
  { value: "lideranca", label: "Liderança" },
];

const EDUCATION_OPTIONS = [
  { value: "fundamental", label: "Ensino fundamental" },
  { value: "medio", label: "Ensino médio" },
  { value: "tecnico", label: "Ensino técnico" },
  { value: "superior_incompleto", label: "Superior incompleto" },
  { value: "superior", label: "Ensino superior" },
  { value: "pos", label: "Pós-graduação" },
  { value: "mestrado", label: "Mestrado" },
  { value: "doutorado", label: "Doutorado" },
  { value: "livre", label: "Livre" },
];

const WORK_MODEL_OPTIONS = [
  { value: "onsite", label: "Presencial" },
  { value: "hybrid", label: "Híbrido" },
  { value: "remote", label: "Remoto" },
];

const WORK_PERIOD_OPTIONS = [
  { value: "full_time", label: "Tempo integral" },
  { value: "part_time", label: "Meio período" },
  { value: "night", label: "Noturno" },
  { value: "shift", label: "Turnos" },
  { value: "flexible", label: "Flexível" },
  { value: "rota", label: "Escala" },
];

const CONTRACT_OPTIONS = [
  { value: "clt", label: "CLT" },
  { value: "pj", label: "PJ" },
  { value: "internship", label: "Estágio" },
  { value: "apprentice", label: "Aprendiz" },
  { value: "temporary", label: "Temporário" },
  { value: "freelance", label: "Freelancer" },
  { value: "cooperative", label: "Cooperativa" },
];

function centsToInput(cents?: number | null): string {
  if (cents === undefined || cents === null) return "";
  const value = cents / 100;
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(".", ",");
}

function inputToCents(value: string): number | undefined {
  const clean = value.trim().replace(/\./g, "").replace(",", ".");
  if (!clean) return undefined;
  const n = Number(clean);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Math.round(n * 100);
}

export default function EditarVagaPage() {
  const params = useParams<{ companyId: string; jobId: string }>();
  const router = useRouter();
  const [job, setJob] = React.useState<JobDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [title, setTitle] = React.useState("");
  const [area, setArea] = React.useState("");
  const [department, setDepartment] = React.useState("");
  const [seniority, setSeniority] = React.useState("pleno");
  const [educationLevel, setEducationLevel] = React.useState("superior");
  const [workModel, setWorkModel] = React.useState("hybrid");
  const [workPeriod, setWorkPeriod] = React.useState("full_time");
  const [contractType, setContractType] = React.useState("clt");
  const [description, setDescription] = React.useState("");
  const [responsibilities, setResponsibilities] = React.useState("");
  const [requirements, setRequirements] = React.useState("");
  const [niceToHave, setNiceToHave] = React.useState("");
  const [salaryMin, setSalaryMin] = React.useState("");
  const [salaryMax, setSalaryMax] = React.useState("");
  const [salaryVisible, setSalaryVisible] = React.useState(true);
  const [vacanciesCount, setVacanciesCount] = React.useState("1");
  const [isPcd, setIsPcd] = React.useState(false);
  const [isConfidential, setIsConfidential] = React.useState(false);
  const [contactName, setContactName] = React.useState("");
  const [contactEmail, setContactEmail] = React.useState("");
  const [contactPhone, setContactPhone] = React.useState("");
  const [requireResume, setRequireResume] = React.useState(true);
  const [requireCoverLetter, setRequireCoverLetter] = React.useState(false);

  React.useEffect(() => {
    let active = true;

    (async () => {
      try {
        const j = await getJob(params.jobId);
        if (!active) return;
        setJob(j);
        setTitle(j.title);
        setArea(j.area ?? "");
        setDepartment(j.department ?? "");
        setSeniority(j.seniority);
        setEducationLevel(j.educationLevel);
        setWorkModel(j.workModel);
        setWorkPeriod(j.workPeriod);
        setContractType(j.contractType);
        setDescription(j.description);
        setResponsibilities(j.responsibilities ?? "");
        setRequirements(j.requirements ?? "");
        setNiceToHave(j.niceToHave ?? "");
        setSalaryMin(centsToInput(j.salaryMinCents));
        setSalaryMax(centsToInput(j.salaryMaxCents));
        setSalaryVisible(j.salaryVisible);
        setVacanciesCount(String(j.vacanciesCount || 1));
        setIsPcd(j.isPcd);
        setIsConfidential(j.isConfidential);
        setContactName(j.contactName);
        setContactEmail(j.contactEmail);
        setContactPhone(j.contactPhone ?? "");
        setRequireResume(j.requireResume);
        setRequireCoverLetter(j.requireCoverLetter);
      } catch {
        if (active) {
          setNotFound(true);
          toast.error("Vaga não encontrada.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [params.jobId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!job) return;
    if (!title.trim()) {
      toast.error("Informe o título da vaga.");
      return;
    }
    const minCents = inputToCents(salaryMin);
    const maxCents = inputToCents(salaryMax);
    if (minCents !== undefined && maxCents !== undefined && maxCents < minCents) {
      toast.error("O salário máximo deve ser maior ou igual ao mínimo.");
      return;
    }
    setSaving(true);
    try {
      await updateJob(job.id, {
        title: title.trim(),
        area: area.trim() || undefined,
        department: department.trim() || undefined,
        seniority,
        educationLevel,
        workModel,
        workPeriod,
        contractType,
        description: description.trim(),
        responsibilities: responsibilities.trim() || undefined,
        requirements: requirements.trim() || undefined,
        niceToHave: niceToHave.trim() || undefined,
        salaryMinCents: minCents,
        salaryMaxCents: maxCents,
        salaryVisible,
        vacanciesCount: Number(vacanciesCount) || 1,
        isPcd,
        isConfidential,
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim() || undefined,
        requireResume,
        requireCoverLetter,
      });
      toast.success("Vaga atualizada.");
      router.push(`/empresa/${params.companyId}/vagas/${job.id}/preview`);
    } catch {
      toast.error("Não foi possível salvar a vaga.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <CompanyLayout title="Editar vaga">
        <p className="p-gutter-xl font-body text-body-sm text-light-on-surface-variant">Carregando vaga...</p>
      </CompanyLayout>
    );
  }

  if (notFound || !job) {
    return (
      <CompanyLayout title="Editar vaga">
        <div className="flex flex-col gap-3">
          <p className="font-body text-body-md text-light-on-surface-variant">Vaga não encontrada.</p>
          <Link
            href={`/empresa/${params.companyId}/vagas`}
            className="inline-flex w-fit items-center gap-1 font-label text-label-md text-bridge-700 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar para vagas
          </Link>
        </div>
      </CompanyLayout>
    );
  }

  const base = `/empresa/${params.companyId}/vagas/${job.id}`;
  const selectClass =
    "rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none";

  return (
    <CompanyLayout title={job.title}>
      <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/empresa/${params.companyId}/vagas`}
            className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
          >
            <ArrowLeft className="h-4 w-4" /> Vagas
          </Link>
          <span className="text-light-on-surface-variant">/</span>
          <h2 className="truncate font-headline text-headline-sm text-navy-900">{job.title}</h2>
          <span className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${jobStatusColor(job.status)}`}>
            {jobStatusLabel(job.status)}
          </span>
          <span className="ml-auto flex items-center gap-3">
            <Link href={`${base}/preview`} className="font-label text-label-md text-bridge-700 hover:underline">
              Ver preview
            </Link>
            <Link href={`${base}/configuracoes`} className="font-label text-label-md text-bridge-700 hover:underline">
              Configurações
            </Link>
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
          {/* Dados da vaga */}
          <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <h3 className="font-headline text-headline-sm text-navy-900">Dados da vaga</h3>
            <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <Label htmlFor="edit-title">Título da vaga *</Label>
                <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} required disabled={saving} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-area">Área</Label>
                <Input id="edit-area" value={area} onChange={(e) => setArea(e.target.value)} disabled={saving} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-department">Departamento</Label>
                <Input id="edit-department" value={department} onChange={(e) => setDepartment(e.target.value)} disabled={saving} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-seniority">Senioridade *</Label>
                <select id="edit-seniority" value={seniority} onChange={(e) => setSeniority(e.target.value)} className={selectClass} disabled={saving}>
                  {SENIORITY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-education">Escolaridade *</Label>
                <select id="edit-education" value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)} className={selectClass} disabled={saving}>
                  {EDUCATION_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-work-model">Modelo de trabalho *</Label>
                <select id="edit-work-model" value={workModel} onChange={(e) => setWorkModel(e.target.value)} className={selectClass} disabled={saving}>
                  {WORK_MODEL_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-work-period">Período *</Label>
                <select id="edit-work-period" value={workPeriod} onChange={(e) => setWorkPeriod(e.target.value)} className={selectClass} disabled={saving}>
                  {WORK_PERIOD_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-contract">Contrato *</Label>
                <select id="edit-contract" value={contractType} onChange={(e) => setContractType(e.target.value)} className={selectClass} disabled={saving}>
                  {CONTRACT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-vacancies">Nº de vagas</Label>
                <Input id="edit-vacancies" type="number" min={1} value={vacanciesCount} onChange={(e) => setVacanciesCount(e.target.value)} disabled={saving} />
              </div>
            </div>
          </section>

          {/* Conteúdo */}
          <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <h3 className="font-headline text-headline-sm text-navy-900">Conteúdo da vaga</h3>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-description">Descrição / Sobre a vaga *</Label>
              <Textarea id="edit-description" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} required disabled={saving} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-responsibilities">Responsabilidades</Label>
              <Textarea id="edit-responsibilities" rows={4} value={responsibilities} onChange={(e) => setResponsibilities(e.target.value)} disabled={saving} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-requirements">Requisitos</Label>
              <Textarea id="edit-requirements" rows={4} value={requirements} onChange={(e) => setRequirements(e.target.value)} disabled={saving} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-nice">Diferenciais (nice to have)</Label>
              <Textarea id="edit-nice" rows={3} value={niceToHave} onChange={(e) => setNiceToHave(e.target.value)} disabled={saving} />
            </div>
          </section>

          {/* Remuneração e flags */}
          <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <h3 className="font-headline text-headline-sm text-navy-900">Remuneração e privacidade</h3>
            <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-salary-min">Salário mínimo (R$)</Label>
                <Input id="edit-salary-min" inputMode="decimal" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} placeholder="Ex.: 8000" disabled={saving} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-salary-max">Salário máximo (R$)</Label>
                <Input id="edit-salary-max" inputMode="decimal" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} placeholder="Ex.: 12000" disabled={saving} />
              </div>
              <div className="flex items-center gap-2.5">
                <Checkbox id="edit-salary-visible" checked={salaryVisible} onCheckedChange={(v) => setSalaryVisible(v === true)} disabled={saving} />
                <Label htmlFor="edit-salary-visible" className="font-body text-body-md font-normal">Exibir faixa salarial na vaga</Label>
              </div>
              <div className="flex items-center gap-2.5">
                <Checkbox id="edit-pcd" checked={isPcd} onCheckedChange={(v) => setIsPcd(v === true)} disabled={saving} />
                <Label htmlFor="edit-pcd" className="font-body text-body-md font-normal">Vaga exclusiva para PcD</Label>
              </div>
              <div className="flex items-center gap-2.5">
                <Checkbox id="edit-confidential" checked={isConfidential} onCheckedChange={(v) => setIsConfidential(v === true)} disabled={saving} />
                <Label htmlFor="edit-confidential" className="font-body text-body-md font-normal">Vaga confidencial (empresa não identificada)</Label>
              </div>
            </div>
          </section>

          {/* Contato e candidatura */}
          <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <h3 className="font-headline text-headline-sm text-navy-900">Contato e candidatura</h3>
            <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-contact-name">Responsável *</Label>
                <Input id="edit-contact-name" value={contactName} onChange={(e) => setContactName(e.target.value)} required disabled={saving} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-contact-email">E-mail *</Label>
                <Input id="edit-contact-email" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} required disabled={saving} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-contact-phone">Telefone</Label>
                <Input id="edit-contact-phone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} disabled={saving} />
              </div>
              <div className="flex items-center gap-2.5">
                <Checkbox id="edit-require-resume" checked={requireResume} onCheckedChange={(v) => setRequireResume(v === true)} disabled={saving} />
                <Label htmlFor="edit-require-resume" className="font-body text-body-md font-normal">Exigir currículo</Label>
              </div>
              <div className="flex items-center gap-2.5">
                <Checkbox id="edit-require-cover" checked={requireCoverLetter} onCheckedChange={(v) => setRequireCoverLetter(v === true)} disabled={saving} />
                <Label htmlFor="edit-require-cover" className="font-body text-body-md font-normal">Exigir carta de apresentação</Label>
              </div>
            </div>
          </section>

          <footer className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/empresa/${params.companyId}/vagas`}
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
            >
              Cancelar
            </Link>
            <div className="flex items-center gap-3">
              <Link
                href={`${base}/preview`}
                className="rounded border border-light-outline px-4 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
              >
                Ver preview
              </Link>
              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" /> {saving ? "Salvando..." : "Salvar alterações"}
              </Button>
            </div>
          </footer>
        </form>
      </div>
    </CompanyLayout>
  );
}
