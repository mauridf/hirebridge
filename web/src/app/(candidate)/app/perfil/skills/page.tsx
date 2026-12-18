"use client";

import * as React from "react";
import { toast } from "sonner";
import { X, Plus } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { ProfileHeader } from "@/components/candidate/profile-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  getProfile,
  setSkills,
  setLanguages,
  searchSkills,
  type CandidateProfile,
} from "@/lib/candidate-api";

export default function SkillsPage() {
  const { user } = useAuth();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [skillQuery, setSkillQuery] = React.useState("");
  const [skillOptions, setSkillOptions] = React.useState<{ id: string; name: string }[]>([]);
  const [selectedSkillId, setSelectedSkillId] = React.useState("");
  const [skillLevel, setSkillLevel] = React.useState("intermediario");
  const [skillYears, setSkillYears] = React.useState("2");

  const [language, setLanguage] = React.useState("");
  const [proficiency, setProficiency] = React.useState("intermediario");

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

  async function handleSearchSkills(q: string) {
    setSkillQuery(q);
    if (q.length < 2) { setSkillOptions([]); return; }
    try {
      const res = await searchSkills(q);
      setSkillOptions(res.map((s) => ({ id: s.id, name: s.name })));
    } catch {
      setSkillOptions([]);
    }
  }

  async function handleAddSkill() {
    if (!selectedSkillId) { toast.error("Selecione uma competência."); return; }
    if (!profile) return;
    setSaving(true);
    try {
      const current = profile.skills.map((s) => ({ skillId: s.skillId, level: s.level, yearsExperience: s.yearsExperience, evidence: s.evidence }));
      const next = [...current, { skillId: selectedSkillId, level: skillLevel, yearsExperience: Number(skillYears) || undefined, evidence: undefined }];
      await setSkills(next);
      setSelectedSkillId(""); setSkillQuery(""); setSkillOptions([]); setSkillYears("2");
      await load();
      toast.success("Competência adicionada.");
    } catch {
      toast.error("Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveSkill(skillId: string) {
    if (!profile) return;
    setSaving(true);
    try {
      const next = profile.skills.filter((s) => s.skillId !== skillId).map((s) => ({ skillId: s.skillId, level: s.level, yearsExperience: s.yearsExperience, evidence: s.evidence }));
      await setSkills(next);
      await load();
      toast.success("Competência removida.");
    } catch {
      toast.error("Não foi possível remover.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddLanguage() {
    if (!language) { toast.error("Informe o idioma."); return; }
    if (!profile) return;
    setSaving(true);
    try {
      const current = profile.languages.map((l) => ({ language: l.language, proficiency: l.proficiency }));
      const next = [...current, { language, proficiency }];
      await setLanguages(next);
      setLanguage("");
      await load();
      toast.success("Idioma adicionado.");
    } catch {
      toast.error("Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !profile) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <ProfileHeader profile={profile} fullName={user?.fullName ?? "Candidato"} />

      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div>
          <h2 className="font-headline text-headline-sm text-navy-900">Competências técnicas e comportamentais</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">Informe seu nível de domínio e tempo de experiência para melhorar o match com vagas.</p>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); handleAddSkill(); }} className="grid grid-cols-1 gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-4 md:grid-cols-12">
          <div className="flex flex-col gap-1 md:col-span-5">
            <Label htmlFor="nova-skill" className="font-label text-label-sm">Competência</Label>
            <Input id="nova-skill" value={skillQuery} onChange={(e) => handleSearchSkills(e.target.value)} placeholder="Ex.: Kubernetes, GraphQL..." />
            {skillOptions.length > 0 && (
              <div className="mt-1 flex max-h-40 flex-col gap-1 overflow-y-auto rounded border border-light-outline-variant bg-light-surface p-1">
                {skillOptions.map((o) => (
                  <button key={o.id} type="button" onClick={() => { setSelectedSkillId(o.id); setSkillQuery(o.name); setSkillOptions([]); }} className="rounded px-2 py-1 text-left font-body text-body-sm hover:bg-light-surface-container">
                    {o.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-1 md:col-span-3">
            <Label htmlFor="nivel-skill" className="font-label text-label-sm">Nível</Label>
            <select id="nivel-skill" value={skillLevel} onChange={(e) => setSkillLevel(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md focus:border-bridge-500 focus:outline-none">
              <option value="avancado">Avançado</option><option value="intermediario">Intermediário</option><option value="basico">Básico</option><option value="especialista">Especialista</option>
            </select>
          </div>
          <div className="flex flex-col gap-1 md:col-span-2">
            <Label htmlFor="anos-skill" className="font-label text-label-sm">Anos</Label>
            <Input id="anos-skill" type="number" min="0" max="30" value={skillYears} onChange={(e) => setSkillYears(e.target.value)} />
          </div>
          <div className="flex items-end md:col-span-2">
            <Button type="submit" disabled={saving} className="w-full"><Plus className="h-4 w-4" /> Adicionar</Button>
          </div>
        </form>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {profile.skills.length === 0 && (
            <p className="font-body text-body-sm text-light-on-surface-variant">Nenhuma competência cadastrada ainda.</p>
          )}
          {profile.skills.map((s) => (
            <div key={s.skillId} className="flex items-center justify-between gap-3 rounded border border-light-outline-variant p-3.5">
              <div className="flex flex-col gap-0.5">
                <span className="font-title text-title-md text-navy-900">{s.name}</span>
                <span className="font-body text-body-sm tabular-nums text-light-on-surface-variant">{s.yearsExperience ?? 0} anos de experiência</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-success-bg px-2.5 py-0.5 font-label text-label-sm text-light-on-surface capitalize">{s.level}</span>
                <Button type="button" variant="ghost" size="icon-sm" onClick={() => handleRemoveSkill(s.skillId)} aria-label={`Remover ${s.name}`}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div>
          <h2 className="font-headline text-headline-sm text-navy-900">Idiomas</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">Idiomas usados em vagas bilíngues ou times internacionais.</p>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); handleAddLanguage(); }} className="grid grid-cols-1 gap-3 rounded border border-light-outline-variant bg-light-surface-container-low p-4 md:grid-cols-12">
          <div className="flex flex-col gap-1 md:col-span-5">
            <Label htmlFor="idioma" className="font-label text-label-sm">Idioma</Label>
            <Input id="idioma" value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="Ex.: Inglês" />
          </div>
          <div className="flex flex-col gap-1 md:col-span-4">
            <Label htmlFor="proficiencia" className="font-label text-label-sm">Proficiência</Label>
            <select id="proficiencia" value={proficiency} onChange={(e) => setProficiency(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3 py-2 font-body text-body-md focus:border-bridge-500 focus:outline-none">
              <option value="basico">Básico</option><option value="intermediario">Intermediário</option><option value="avancado">Avançado</option><option value="fluente">Fluente</option><option value="nativo">Nativo</option>
            </select>
          </div>
          <div className="flex items-end md:col-span-3">
            <Button type="submit" disabled={saving} className="w-full"><Plus className="h-4 w-4" /> Adicionar</Button>
          </div>
        </form>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {profile.languages.length === 0 && (
            <p className="font-body text-body-sm text-light-on-surface-variant">Nenhum idioma cadastrado ainda.</p>
          )}
          {profile.languages.map((l) => (
            <div key={l.id} className="flex items-center justify-between gap-3 rounded border border-light-outline-variant p-4">
              <div>
                <p className="font-title text-title-md text-navy-900">{l.language}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant capitalize">{l.proficiency}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}