"use client";

import * as React from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { ProfileHeader } from "@/components/candidate/profile-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  getProfile,
  createEducation,
  deleteEducation,
  type CandidateProfile,
} from "@/lib/candidate-api";

export default function FormacaoPage() {
  const { user } = useAuth();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [institution, setInstitution] = React.useState("");
  const [degree, setDegree] = React.useState("");
  const [fieldOfStudy, setFieldOfStudy] = React.useState("");
  const [level, setLevel] = React.useState("Superior");
  const [startYear, setStartYear] = React.useState("");
  const [endYear, setEndYear] = React.useState("");
  const [status, setStatus] = React.useState("completed");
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
    if (!institution || !degree) {
      toast.error("Preencha instituição e curso.");
      return;
    }
    setSaving(true);
    try {
      await createEducation({
        institution,
        degree,
        fieldOfStudy: fieldOfStudy || undefined,
        level,
        startYear: startYear ? Number(startYear) : undefined,
        endYear: endYear ? Number(endYear) : undefined,
        status,
        description: description || undefined,
      });
      setInstitution(""); setDegree(""); setFieldOfStudy(""); setStartYear(""); setEndYear(""); setDescription("");
      await load();
      toast.success("Formação adicionada.");
    } catch {
      toast.error("Não foi possível salvar a formação.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteEducation(id);
      await load();
      toast.success("Formação removida.");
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

      <div>
        <h2 className="font-headline text-headline-sm text-navy-900">Formação acadêmica</h2>
        <p className="font-body text-body-md text-light-on-surface-variant">Graduações, pós-graduações e cursos técnicos concluídos ou em andamento.</p>
      </div>

      <section aria-label="Lista de formações acadêmicas" className="flex flex-col gap-gutter-md">
        {profile.education.length === 0 && (
          <p className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg font-body text-body-sm text-light-on-surface-variant">
            Nenhuma formação cadastrada ainda.
          </p>
        )}
        {profile.education.map((edu) => (
          <article key={edu.id} className="flex flex-wrap items-start justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-light-primary-container text-light-on-primary-container">
                <span className="text-lg">🎓</span>
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-title text-title-md text-navy-900">{edu.degree}</h3>
                  <span className="rounded-full bg-success-bg px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">
                    {edu.status === "completed" ? "Concluído" : edu.status === "in_progress" ? "Em andamento" : "Incompleto"}
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface">{edu.institution}{edu.fieldOfStudy ? ` · ${edu.fieldOfStudy}` : ""}</p>
                <span className="font-mono text-mono-md tabular-nums text-light-on-surface-variant">
                  {edu.startYear ?? "?"} – {edu.endYear ?? "Atual"}
                </span>
                {edu.description && <p className="pt-1 font-body text-body-md text-light-on-surface-variant">{edu.description}</p>}
              </div>
            </div>
            <Button type="button" variant="outline" size="icon-sm" onClick={() => handleDelete(edu.id)} aria-label="Remover formação">
              <Trash2 className="h-4 w-4" />
            </Button>
          </article>
        ))}
      </section>

      <form onSubmit={handleAdd} className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <h3 className="border-b border-light-outline-variant pb-3 font-title text-title-lg text-navy-900">Adicionar formação acadêmica</h3>
        <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="form-instituicao">Instituição de ensino *</Label>
            <Input id="form-instituicao" value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="Ex.: USP" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="form-grau">Grau / Nível *</Label>
            <select id="form-grau" value={level} onChange={(e) => setLevel(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none">
              <option>Superior</option><option>Pós</option><option>Mestrado</option><option>Doutorado</option><option>Técnico</option><option>Médio</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="form-curso">Curso *</Label>
            <Input id="form-curso" value={degree} onChange={(e) => setDegree(e.target.value)} placeholder="Ex.: Ciência da Computação" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="form-area">Área de estudo</Label>
            <Input id="form-area" value={fieldOfStudy} onChange={(e) => setFieldOfStudy(e.target.value)} placeholder="Ex.: Engenharia de Software" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="form-inicio">Ano de início</Label>
            <Input id="form-inicio" type="number" value={startYear} onChange={(e) => setStartYear(e.target.value)} placeholder="2020" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="form-fim">Ano de conclusão</Label>
            <Input id="form-fim" type="number" value={endYear} onChange={(e) => setEndYear(e.target.value)} placeholder="2024" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="form-status">Situação</Label>
            <select id="form-status" value={status} onChange={(e) => setStatus(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-bridge-500 focus:outline-none">
              <option value="completed">Concluído</option><option value="in_progress">Em andamento</option><option value="incomplete">Incompleto</option>
            </select>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="outline">Cancelar</Button>
          <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar formação"}</Button>
        </div>
      </form>
    </div>
  );
}