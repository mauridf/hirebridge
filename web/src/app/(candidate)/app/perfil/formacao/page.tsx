"use client";

import * as React from "react";
import { toast } from "sonner";
import { Award, Pencil, Plus, Trash2, X } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { ProfileHeader } from "@/components/candidate/profile-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  getProfile,
  createEducation,
  updateEducation,
  deleteEducation,
  createCertification,
  deleteCertification,
  type CandidateProfile,
  type EducationDto,
} from "@/lib/candidate-api";

const LEVEL_OPTIONS = [
  "Bacharelado",
  "Tecnólogo",
  "Pós-graduação",
  "MBA",
  "Mestrado",
  "Doutorado",
  "Técnico",
];

const STATUS_OPTIONS = [
  { value: "completed", label: "Concluído" },
  { value: "in_progress", label: "Em andamento" },
  { value: "incomplete", label: "Incompleto" },
];

function statusLabel(status: string): string {
  const normalized = status.toLowerCase().replace(/[^a-z]/g, "");
  if (normalized === "inprogress") return "Em andamento";
  if (normalized === "incomplete") return "Incompleto";
  return "Concluído";
}

function normalizeStatus(status: string): string {
  const normalized = status.toLowerCase().replace(/[^a-z]/g, "");
  if (normalized === "inprogress") return "in_progress";
  if (normalized === "incomplete") return "incomplete";
  return "completed";
}

export default function FormacaoPage() {
  const { user } = useAuth();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [savingCert, setSavingCert] = React.useState(false);

  // Formação
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [institution, setInstitution] = React.useState("");
  const [degree, setDegree] = React.useState("");
  const [fieldOfStudy, setFieldOfStudy] = React.useState("");
  const [level, setLevel] = React.useState(LEVEL_OPTIONS[0]);
  const [startYear, setStartYear] = React.useState("");
  const [endYear, setEndYear] = React.useState("");
  const [status, setStatus] = React.useState("completed");
  const [description, setDescription] = React.useState("");
  const eduFormRef = React.useRef<HTMLFormElement | null>(null);

  // Certificações
  const [certFormOpen, setCertFormOpen] = React.useState(false);
  const [certName, setCertName] = React.useState("");
  const [certIssuer, setCertIssuer] = React.useState("");
  const [certIssueDate, setCertIssueDate] = React.useState("");
  const [certExpiryDate, setCertExpiryDate] = React.useState("");
  const [certCredentialUrl, setCertCredentialUrl] = React.useState("");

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

  function resetEducationForm() {
    setEditingId(null);
    setInstitution("");
    setDegree("");
    setFieldOfStudy("");
    setLevel(LEVEL_OPTIONS[0]);
    setStartYear("");
    setEndYear("");
    setStatus("completed");
    setDescription("");
  }

  function handleEditEducation(edu: EducationDto) {
    setEditingId(edu.id);
    setInstitution(edu.institution);
    setDegree(edu.degree);
    setFieldOfStudy(edu.fieldOfStudy ?? "");
    setLevel(edu.level || LEVEL_OPTIONS[0]);
    setStartYear(edu.startYear ? String(edu.startYear) : "");
    setEndYear(edu.endYear ? String(edu.endYear) : "");
    setStatus(normalizeStatus(edu.status));
    setDescription(edu.description ?? "");
    requestAnimationFrame(() => eduFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function handleSubmitEducation(e: React.FormEvent) {
    e.preventDefault();
    if (!institution.trim() || !degree.trim()) {
      toast.error("Preencha instituição e curso.");
      return;
    }
    const start = startYear ? Number(startYear) : undefined;
    const end = endYear ? Number(endYear) : undefined;
    if (start && end && end < start) {
      toast.error("O ano de conclusão deve ser posterior ao ano de início.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        institution: institution.trim(),
        degree: degree.trim(),
        fieldOfStudy: fieldOfStudy.trim() || undefined,
        level,
        startYear: start,
        endYear: end,
        status,
        description: description.trim() || undefined,
      };
      if (editingId) {
        await updateEducation(editingId, payload);
        toast.success("Formação atualizada.");
      } else {
        await createEducation(payload);
        toast.success("Formação adicionada.");
      }
      resetEducationForm();
      await load();
    } catch {
      toast.error(editingId ? "Não foi possível atualizar a formação." : "Não foi possível salvar a formação.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteEducation(id: string) {
    try {
      await deleteEducation(id);
      if (editingId === id) resetEducationForm();
      await load();
      toast.success("Formação removida.");
    } catch {
      toast.error("Não foi possível remover.");
    }
  }

  function resetCertForm() {
    setCertName("");
    setCertIssuer("");
    setCertIssueDate("");
    setCertExpiryDate("");
    setCertCredentialUrl("");
  }

  async function handleAddCertification(e: React.FormEvent) {
    e.preventDefault();
    if (!certName.trim()) {
      toast.error("Informe o nome da certificação.");
      return;
    }
    setSavingCert(true);
    try {
      await createCertification({
        name: certName.trim(),
        issuer: certIssuer.trim() || undefined,
        issueDate: certIssueDate || undefined,
        expiryDate: certExpiryDate || undefined,
        credentialUrl: certCredentialUrl.trim() || undefined,
      });
      resetCertForm();
      setCertFormOpen(false);
      await load();
      toast.success("Certificação adicionada.");
    } catch {
      toast.error("Não foi possível salvar a certificação.");
    } finally {
      setSavingCert(false);
    }
  }

  async function handleDeleteCertification(id: string) {
    try {
      await deleteCertification(id);
      await load();
      toast.success("Certificação removida.");
    } catch {
      toast.error("Não foi possível remover a certificação.");
    }
  }

  if (loading || !profile) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  const levelOptions =
    level && !LEVEL_OPTIONS.includes(level) ? [level, ...LEVEL_OPTIONS] : LEVEL_OPTIONS;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <ProfileHeader profile={profile} fullName={user?.fullName ?? "Candidato"} />

      <div>
        <h2 className="font-headline text-headline-sm text-navy-900">Formação acadêmica</h2>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Graduações, pós-graduações e cursos técnicos concluídos ou em andamento.
        </p>
      </div>

      <section aria-label="Lista de formações acadêmicas" className="flex flex-col gap-gutter-md">
        {profile.education.length === 0 && (
          <p className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg font-body text-body-sm text-light-on-surface-variant">
            Nenhuma formação cadastrada ainda.
          </p>
        )}
        {profile.education.map((edu) => (
          <article
            key={edu.id}
            className={`flex flex-wrap items-start justify-between gap-4 rounded-md border bg-light-surface p-gutter-lg ${
              editingId === edu.id ? "border-bridge-500" : "border-light-outline-variant"
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-light-primary-container text-light-on-primary-container">
                <span className="text-lg" aria-hidden="true">
                  🎓
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-title text-title-md text-navy-900">{edu.degree}</h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-label text-label-sm text-light-on-surface ${
                      normalizeStatus(edu.status) === "completed"
                        ? "bg-success-bg"
                        : normalizeStatus(edu.status) === "in_progress"
                          ? "bg-info-bg"
                          : "bg-warning-bg"
                    }`}
                  >
                    {statusLabel(edu.status)}
                  </span>
                  {edu.level && (
                    <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">
                      {edu.level}
                    </span>
                  )}
                </div>
                <p className="font-body text-body-md text-light-on-surface">
                  {edu.institution}
                  {edu.fieldOfStudy ? ` · ${edu.fieldOfStudy}` : ""}
                </p>
                <span className="font-mono text-mono-md tabular-nums text-light-on-surface-variant">
                  {edu.startYear ?? "?"} – {edu.endYear ?? (normalizeStatus(edu.status) === "in_progress" ? "Atual" : "?")}
                </span>
                {edu.description && (
                  <p className="pt-1 font-body text-body-md text-light-on-surface-variant">{edu.description}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => handleEditEducation(edu)}>
                <Pencil className="h-4 w-4" /> Editar
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => handleDeleteEducation(edu.id)}
                aria-label={`Remover formação ${edu.degree}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </article>
        ))}
      </section>

      <form
        ref={eduFormRef}
        onSubmit={handleSubmitEducation}
        aria-label={editingId ? "Editar formação acadêmica" : "Adicionar formação acadêmica"}
        className="flex scroll-mt-6 flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
      >
        <div className="flex items-center justify-between gap-3 border-b border-light-outline-variant pb-3">
          <h3 className="font-title text-title-lg text-navy-900">
            {editingId ? "Editar formação acadêmica" : "Adicionar formação acadêmica"}
          </h3>
          {editingId && (
            <Button type="button" variant="ghost" size="sm" onClick={resetEducationForm}>
              <X className="h-4 w-4" /> Cancelar edição
            </Button>
          )}
        </div>
        <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="form-instituicao">Instituição de ensino *</Label>
            <Input
              id="form-instituicao"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="Ex.: USP"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="form-grau">Grau / Nível *</Label>
            <select
              id="form-grau"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none"
            >
              {levelOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="form-curso">Curso *</Label>
            <Input
              id="form-curso"
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              placeholder="Ex.: Ciência da Computação"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="form-area">Área de estudo</Label>
            <Input
              id="form-area"
              value={fieldOfStudy}
              onChange={(e) => setFieldOfStudy(e.target.value)}
              placeholder="Ex.: Engenharia de Software"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="form-inicio">Ano de início</Label>
            <Input
              id="form-inicio"
              type="number"
              min={1950}
              max={2100}
              value={startYear}
              onChange={(e) => setStartYear(e.target.value)}
              placeholder="2020"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="form-fim">Ano de conclusão</Label>
            <Input
              id="form-fim"
              type="number"
              min={1950}
              max={2100}
              value={endYear}
              onChange={(e) => setEndYear(e.target.value)}
              placeholder="2024"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="form-status">Situação</Label>
            <select
              id="form-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              resetEducationForm();
            }}
            disabled={saving}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Salvando..." : editingId ? "Salvar alterações" : "Salvar formação"}
          </Button>
        </div>
      </form>

      {/* Certificações e credenciais */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant pt-6">
        <div>
          <h2 className="flex items-center gap-2 font-headline text-headline-sm text-navy-900">
            <Award className="h-4 w-4 text-bridge-700" /> Certificações e credenciais
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Certificados técnicos, cursos e credenciais profissionais que reforçam seu perfil.
          </p>
        </div>
        {!certFormOpen && (
          <Button type="button" variant="outline" onClick={() => setCertFormOpen(true)}>
            <Plus className="h-4 w-4" /> Adicionar certificação
          </Button>
        )}
      </div>

      <section aria-label="Lista de certificações" className="flex flex-col gap-gutter-md">
        {profile.certifications.length === 0 && (
          <p className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg font-body text-body-sm text-light-on-surface-variant">
            Nenhuma certificação cadastrada ainda.
          </p>
        )}
        {profile.certifications.map((cert) => (
          <article
            key={cert.id}
            className="flex flex-wrap items-start justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-light-primary-container text-light-on-primary-container">
                <Award className="h-5 w-5" />
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="font-title text-title-md text-navy-900">{cert.name}</h3>
                <p className="font-body text-body-md text-light-on-surface">
                  {cert.issuer || "Instituição não informada"}
                  {cert.issueDate ? ` · Emitida em ${new Date(`${cert.issueDate}T00:00:00`).toLocaleDateString("pt-BR")}` : ""}
                  {cert.expiryDate ? ` · Válida até ${new Date(`${cert.expiryDate}T00:00:00`).toLocaleDateString("pt-BR")}` : ""}
                </p>
                {cert.credentialUrl && (
                  <a
                    href={cert.credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-label text-label-md text-bridge-700 hover:underline"
                  >
                    Ver credencial
                  </a>
                )}
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => handleDeleteCertification(cert.id)}
              aria-label={`Remover certificação ${cert.name}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </article>
        ))}
      </section>

      {certFormOpen && (
        <form
          onSubmit={handleAddCertification}
          aria-label="Adicionar certificação"
          className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
        >
          <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
            <h3 className="font-title text-title-lg text-navy-900">Adicionar certificação</h3>
            <button
              type="button"
              onClick={() => {
                resetCertForm();
                setCertFormOpen(false);
              }}
              aria-label="Fechar formulário de certificação"
              className="inline-flex h-8 w-8 items-center justify-center rounded text-light-on-surface-variant hover:bg-light-surface-container"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cert-nome">Nome da certificação *</Label>
              <Input
                id="cert-nome"
                value={certName}
                onChange={(e) => setCertName(e.target.value)}
                placeholder="Ex.: AZ-204 Azure Developer Associate"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cert-emissor">Instituição emissora</Label>
              <Input
                id="cert-emissor"
                value={certIssuer}
                onChange={(e) => setCertIssuer(e.target.value)}
                placeholder="Ex.: Microsoft"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cert-emissao">Data de emissão</Label>
              <Input
                id="cert-emissao"
                type="date"
                value={certIssueDate}
                onChange={(e) => setCertIssueDate(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cert-validade">Validade (opcional)</Label>
              <Input
                id="cert-validade"
                type="date"
                value={certExpiryDate}
                onChange={(e) => setCertExpiryDate(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5 md:col-span-2">
              <Label htmlFor="cert-url">Link da credencial (opcional)</Label>
              <Input
                id="cert-url"
                type="url"
                value={certCredentialUrl}
                onChange={(e) => setCertCredentialUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                resetCertForm();
                setCertFormOpen(false);
              }}
              disabled={savingCert}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={savingCert}>
              {savingCert ? "Salvando..." : "Salvar certificação"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
