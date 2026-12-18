"use client";

import * as React from "react";
import { toast } from "sonner";
import { Pencil, Trash2 } from "lucide-react";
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
  deleteExperience,
  formatDateBR,
  type CandidateProfile,
} from "@/lib/candidate-api";

export default function ExperienciasPage() {
  const { user } = useAuth();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [companyName, setCompanyName] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [employmentType, setEmploymentType] = React.useState("CLT");
  const [location, setLocation] = React.useState("");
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

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!companyName || !title || !startDate) {
      toast.error("Preencha cargo, empresa e data de início.");
      return;
    }
    setSaving(true);
    try {
      await createExperience({
        companyName,
        title,
        employmentType,
        location,
        startDate,
        endDate: isCurrent ? undefined : endDate || undefined,
        isCurrent,
        description,
        achievementsJson: "[]",
        skills: [],
        sortOrder: (profile?.experiences.length ?? 0) + 1,
      });
      setCompanyName(""); setTitle(""); setLocation(""); setStartDate(""); setEndDate(""); setDescription(""); setIsCurrent(false);
      await load();
      toast.success("Experiência adicionada.");
    } catch {
      toast.error("Não foi possível salvar a experiência.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteExperience(id);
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
          <p className="font-body text-body-md text-light-on-surface-variant">Suas experiências alimentam a geração de currículos e o match com vagas.</p>
        </div>
      </div>

      <section aria-label="Histórico profissional" className="flex flex-col gap-gutter-md">
        {profile.experiences.length === 0 && (
          <p className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg font-body text-body-sm text-light-on-surface-variant">
            Nenhuma experiência cadastrada ainda.
          </p>
        )}
        {profile.experiences.map((exp) => (
          <article key={exp.id} className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-light-primary-container text-light-on-primary-container">
                  <span className="text-lg">🏢</span>
                </div>
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-title text-title-md text-navy-900">{exp.title}</h3>
                    {exp.isCurrent && <span className="rounded-full bg-success-bg px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">Emprego atual</span>}
                    {exp.employmentType && <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant">{exp.employmentType}</span>}
                  </div>
                  <p className="font-body text-body-md text-light-on-surface">{exp.companyName}{exp.location ? ` · ${exp.location}` : ""}</p>
                  <span className="font-mono text-mono-md tabular-nums text-light-on-surface-variant">
                    {formatDateBR(exp.startDate)} – {exp.isCurrent ? "Atual" : formatDateBR(exp.endDate)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" disabled>
                  <Pencil className="h-4 w-4" /> Editar
                </Button>
                <Button type="button" variant="outline" size="icon-sm" onClick={() => handleDelete(exp.id)} aria-label="Remover experiência">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {exp.description && (
              <p className="whitespace-pre-line font-body text-body-md text-light-on-surface-variant">{exp.description}</p>
            )}
          </article>
        ))}
      </section>

      <form onSubmit={handleAdd} className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
          <h3 className="font-title text-title-lg text-navy-900">Adicionar nova experiência</h3>
          <span className="font-label text-label-sm text-light-on-surface-variant">Campos com * são obrigatórios</span>
        </div>

        <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="exp-cargo">Cargo *</Label>
            <Input id="exp-cargo" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Desenvolvedora Backend Sênior" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="exp-empresa">Empresa *</Label>
            <Input id="exp-empresa" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Ex.: Banco Digital Sul" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="exp-regime">Tipo de vínculo *</Label>
            <select id="exp-regime" value={employmentType} onChange={(e) => setEmploymentType(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none">
              <option>CLT</option><option>PJ</option><option>Estágio</option><option>Freelance</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="exp-local">Localidade e modelo</Label>
            <Input id="exp-local" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Ex.: São Paulo, SP · Remoto" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="exp-inicio">Data de início *</Label>
            <Input id="exp-inicio" type="month" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="exp-fim">Data de término</Label>
            <Input id="exp-fim" type="month" value={endDate} onChange={(e) => setEndDate(e.target.value)} disabled={isCurrent} />
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Checkbox id="exp-atual" checked={isCurrent} onCheckedChange={(v) => setIsCurrent(v === true)} />
          <Label htmlFor="exp-atual" className="font-body text-body-md font-normal text-light-on-surface">Trabalho atualmente neste cargo</Label>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="exp-desc">Principais entregas e resultados</Label>
          <Textarea id="exp-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descreva projetos, métricas de impacto e tecnologias utilizadas..." />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="outline">Cancelar</Button>
          <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar experiência"}</Button>
        </div>
      </form>
    </div>
  );
}