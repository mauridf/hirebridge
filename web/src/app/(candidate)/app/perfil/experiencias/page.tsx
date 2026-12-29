"use client";

import * as React from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { ProfileHeader } from "@/components/candidate/profile-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  getProfile,
  createExperience,
  updateExperience,
  deleteExperience,
  formatDateBR,
  type CandidateProfile,
  type ExperienceDto,
} from "@/lib/candidate-api";

const WORK_MODELS = [
  { value: "", label: "Não informar" },
  { value: "remote", label: "Remoto" },
  { value: "hybrid", label: "Híbrido" },
  { value: "onsite", label: "Presencial" },
];

/** Converte "YYYY-MM" (input type=month) para "YYYY-MM-01" (DateOnly do backend). */
function toBackendDate(value: string): string | undefined {
  if (!value) return undefined;
  return value.length === 7 ? `${value}-01` : value;
}

/** Converte "YYYY-MM-DD" para "YYYY-MM" para preencher input type=month. */
function toMonthInput(value?: string): string {
  if (!value) return "";
  return value.length >= 7 ? value.slice(0, 7) : value;
}

function durationInMonths(startDate: string, endDate: string | undefined, isCurrent: boolean): number | null {
  const [sy, sm] = startDate.split("-").map(Number);
  if (!sy || !sm) return null;
  let ey: number;
  let em: number;
  if (isCurrent || !endDate) {
    const now = new Date();
    ey = now.getFullYear();
    em = now.getMonth() + 1;
  } else {
    const [y, m] = endDate.split("-").map(Number);
    if (!y || !m) return null;
    ey = y;
    em = m;
  }
  const months = (ey - sy) * 12 + (em - sm);
  return Math.max(0, months);
}

function durationLabel(startDate: string, endDate: string | undefined, isCurrent: boolean): string {
  const months = durationInMonths(startDate, endDate, isCurrent);
  if (months === null) return "";
  if (months < 1) return "Menos de 1 mês";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return `${rest} ${rest === 1 ? "mês" : "meses"}`;
  if (rest === 0) return `${years} ${years === 1 ? "ano" : "anos"}`;
  return `${years} ${years === 1 ? "ano" : "anos"} e ${rest} ${rest === 1 ? "mês" : "meses"}`;
}

export default function ExperienciasPage() {
  const { user } = useAuth();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const formRef = React.useRef<HTMLFormElement | null>(null);

  const [companyName, setCompanyName] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [employmentType, setEmploymentType] = React.useState("CLT");
  const [location, setLocation] = React.useState("");
  const [workModel, setWorkModel] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [isCurrent, setIsCurrent] = React.useState(false);
  const [description, setDescription] = React.useState("");

  async function load() {
    try {
      const p = await getProfile();
      setProfile(p);
    } catch {
      toast.error("Não foi possível carregar o perfil.");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const p = await getProfile();
        if (!cancelled) setProfile(p);
      } catch {
        if (!cancelled) toast.error("Não foi possível carregar o perfil.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function resetForm() {
    setCompanyName("");
    setTitle("");
    setEmploymentType("CLT");
    setLocation("");
    setWorkModel("");
    setStartDate("");
    setEndDate("");
    setIsCurrent(false);
    setDescription("");
    setEditingId(null);
  }

  function handleOpenAdd() {
    resetForm();
    setFormOpen(true);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function handleCancel() {
    resetForm();
    setFormOpen(false);
  }

  function handleEdit(exp: ExperienceDto) {
    setEditingId(exp.id);
    setCompanyName(exp.companyName);
    setTitle(exp.title);
    setEmploymentType(exp.employmentType || "CLT");
    setLocation(exp.location ?? "");
    setWorkModel(exp.workModel ?? "");
    setStartDate(toMonthInput(exp.startDate));
    setEndDate(toMonthInput(exp.endDate));
    setIsCurrent(exp.isCurrent);
    setDescription(exp.description ?? "");
    setFormOpen(true);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!companyName.trim() || !title.trim() || !startDate) {
      toast.error("Preencha cargo, empresa e data de início.");
      return;
    }
    if (!isCurrent && endDate && endDate < startDate) {
      toast.error("A data de término deve ser posterior à data de início.");
      return;
    }
    setSaving(true);
    try {
      const editing = editingId ? profile?.experiences.find((x) => x.id === editingId) : undefined;
      const payload = {
        companyName: companyName.trim(),
        title: title.trim(),
        employmentType: employmentType || undefined,
        location: location.trim() || undefined,
        workModel: workModel || undefined,
        startDate: toBackendDate(startDate) ?? "",
        endDate: isCurrent ? undefined : toBackendDate(endDate),
        isCurrent,
        description: description.trim() || undefined,
        achievementsJson: editing?.achievementsJson || "[]",
        skills: editing?.skills ?? [],
        sortOrder: editing?.sortOrder ?? (profile?.experiences.length ?? 0) + 1,
      };
      if (editingId) {
        await updateExperience(editingId, payload);
        toast.success("Experiência atualizada.");
      } else {
        await createExperience(payload);
        toast.success("Experiência adicionada.");
      }
      resetForm();
      setFormOpen(false);
      await load();
    } catch {
      toast.error(editingId ? "Não foi possível atualizar a experiência." : "Não foi possível salvar a experiência.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteExperience(id);
      if (editingId === id) handleCancel();
      await load();
      toast.success("Experiência removida.");
    } catch {
      toast.error("Não foi possível remover.");
    }
  }

  if (loading || !profile) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <ProfileHeader profile={profile} fullName={user?.fullName ?? "Candidato"} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-sm text-navy-900">Experiências profissionais</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Suas experiências alimentam a geração de currículos e o match com vagas.
          </p>
        </div>
        {!formOpen && (
          <Button type="button" onClick={handleOpenAdd}>
            <Plus className="h-4 w-4" /> Adicionar experiência
          </Button>
        )}
      </div>

      <section aria-label="Histórico profissional" className="flex flex-col gap-gutter-md">
        {profile.experiences.length === 0 && (
          <p className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg font-body text-body-sm text-light-on-surface-variant">
            Nenhuma experiência cadastrada ainda. Use o botão &ldquo;Adicionar experiência&rdquo; para começar.
          </p>
        )}
        {profile.experiences.map((exp) => {
          const duration = durationLabel(exp.startDate, exp.endDate, exp.isCurrent);
          const modelLabel = WORK_MODELS.find((m) => m.value === exp.workModel)?.label;
          return (
            <article
              key={exp.id}
              className={`flex flex-col gap-3 rounded-md border bg-light-surface p-gutter-lg ${
                editingId === exp.id ? "border-bridge-500" : "border-light-outline-variant"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-light-primary-container text-light-on-primary-container">
                    <span className="text-lg" aria-hidden="true">
                      🏢
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-title text-title-md text-navy-900">{exp.title}</h3>
                      {exp.isCurrent && (
                        <span className="rounded-full bg-success-bg px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">
                          Emprego atual
                        </span>
                      )}
                      {exp.employmentType && (
                        <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">
                          {exp.employmentType}
                        </span>
                      )}
                    </div>
                    <p className="font-body text-body-md text-light-on-surface">
                      {exp.companyName}
                      {exp.location ? ` · ${exp.location}` : ""}
                      {exp.workModel && modelLabel && modelLabel !== "Não informar" ? ` · ${modelLabel}` : ""}
                    </p>
                    <span className="font-mono text-mono-md tabular-nums text-light-on-surface-variant">
                      {formatDateBR(exp.startDate)} – {exp.isCurrent ? "Atual" : formatDateBR(exp.endDate)}
                      {duration ? ` · ${duration}` : ""}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => handleEdit(exp)}>
                    <Pencil className="h-4 w-4" /> Editar
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    onClick={() => handleDelete(exp.id)}
                    aria-label={`Remover experiência ${exp.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              {exp.description && (
                <p className="whitespace-pre-line font-body text-body-md text-light-on-surface-variant">{exp.description}</p>
              )}
            </article>
          );
        })}
      </section>

      {formOpen && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          aria-label={editingId ? "Editar experiência" : "Adicionar experiência"}
          className="flex scroll-mt-6 flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
        >
          <div className="flex items-center justify-between gap-3 border-b border-light-outline-variant pb-3">
            <h3 className="font-title text-title-lg text-navy-900">
              {editingId ? "Editar experiência" : "Adicionar nova experiência"}
            </h3>
            <div className="flex items-center gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant">Campos com * são obrigatórios</span>
              <button
                type="button"
                onClick={handleCancel}
                aria-label="Fechar formulário"
                className="inline-flex h-8 w-8 items-center justify-center rounded text-light-on-surface-variant hover:bg-light-surface-container"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="exp-cargo">Cargo *</Label>
              <Input
                id="exp-cargo"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Desenvolvedora Backend Sênior"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="exp-empresa">Empresa *</Label>
              <Input
                id="exp-empresa"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Ex.: Banco Digital Sul"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="exp-regime">Tipo de vínculo *</Label>
              <select
                id="exp-regime"
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none"
              >
                <option>CLT</option>
                <option>PJ</option>
                <option>Estágio</option>
                <option>Freelance</option>
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="exp-modelo">Modelo de trabalho</Label>
              <select
                id="exp-modelo"
                value={workModel}
                onChange={(e) => setWorkModel(e.target.value)}
                className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none"
              >
                {WORK_MODELS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="exp-local">Localidade</Label>
              <Input
                id="exp-local"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ex.: São Paulo, SP"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="exp-inicio">Data de início *</Label>
              <Input id="exp-inicio" type="month" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="exp-fim">Data de término</Label>
              <Input
                id="exp-fim"
                type="month"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                disabled={isCurrent}
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Checkbox id="exp-atual" checked={isCurrent} onCheckedChange={(v) => setIsCurrent(v === true)} />
            <Label htmlFor="exp-atual" className="font-body text-body-md font-normal text-light-on-surface">
              Trabalho atualmente neste cargo
            </Label>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="exp-desc">Principais entregas e resultados</Label>
            <Textarea
              id="exp-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva projetos, métricas de impacto e tecnologias utilizadas..."
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={handleCancel} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando..." : editingId ? "Salvar alterações" : "Salvar experiência"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
