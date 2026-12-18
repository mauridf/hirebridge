"use client";

import * as React from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { ProfileHeader } from "@/components/candidate/profile-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  getProfile,
  updatePreferences,
  setCandidatePreference,
  recalculateCompleteness,
  formatSalaryCents,
  parseSalaryToCents,
  type CandidateProfile,
} from "@/lib/candidate-api";

const WORK_MODELS = ["remote", "hybrid", "onsite"];
const CONTRACTS = ["clt", "pj", "internship", "temporary", "freelance"];

export default function PreferenciasPage() {
  const { user } = useAuth();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [desiredRole, setDesiredRole] = React.useState("");
  const [desiredSeniority, setDesiredSeniority] = React.useState("");
  const [salary, setSalary] = React.useState("");
  const [availability, setAvailability] = React.useState("");
  const [relocate, setRelocate] = React.useState(false);
  const [workModels, setWorkModels] = React.useState<string[]>([]);
  const [contracts, setContracts] = React.useState<string[]>([]);
  const [locations, setLocations] = React.useState("");

  React.useEffect(() => {
    (async () => {
      try {
        const p = await getProfile();
        setProfile(p);
        setDesiredRole(p.desiredRole ?? "");
        setDesiredSeniority(p.desiredSeniority ?? "");
        setSalary(p.desiredSalaryCents ? formatSalaryCents(p.desiredSalaryCents) : "");
        setAvailability(p.availability ?? "");
        setRelocate(p.willingToRelocate);
        if (p.preferences) {
          setWorkModels(p.preferences.desiredWorkModels ?? []);
          setContracts(p.preferences.desiredContracts ?? []);
          setLocations((p.preferences.desiredLocations ?? []).join(", "));
        }
      } catch {
        toast.error("Não foi possível carregar o perfil.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  function toggle(list: string[], setList: (v: string[]) => void, value: string) {
    setList(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const salaryCents = parseSalaryToCents(salary);
      await updatePreferences({
        desiredRole,
        desiredSeniority,
        desiredSalaryCents: salaryCents,
        availability: availability || undefined,
        willingToRelocate: relocate,
      });
      await setCandidatePreference({
        desiredTitles: desiredRole ? [desiredRole] : [],
        desiredLocations: locations ? locations.split(",").map((s) => s.trim()).filter(Boolean) : [],
        desiredWorkModels: workModels,
        desiredContracts: contracts,
        desiredIndustries: profile?.preferences?.desiredIndustries ?? [],
        minSalaryCents: salaryCents,
        availability: availability || undefined,
        relocate,
      });
      await recalculateCompleteness();
      const p = await getProfile();
      setProfile(p);
      toast.success("Preferências salvas.");
    } catch {
      toast.error("Não foi possível salvar as preferências.");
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

      <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div>
          <h2 className="font-headline text-headline-sm text-navy-900">Preferências de vaga</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">Usadas para recomendar vagas e calcular o match explicável.</p>
        </div>

        <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cargo">Cargo desejado</Label>
            <Input id="cargo" value={desiredRole} onChange={(e) => setDesiredRole(e.target.value)} placeholder="Ex.: Desenvolvedora Backend .NET" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="senioridade">Senioridade</Label>
            <select id="senioridade" value={desiredSeniority} onChange={(e) => setDesiredSeniority(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none">
              <option value="">Qualquer</option><option value="estagio">Estágio</option><option value="junior">Júnior</option><option value="pleno">Pleno</option><option value="senior">Sênior</option><option value="especialista">Especialista</option><option value="lideranca">Liderança</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pretensao">Pretensão mensal (CLT)</Label>
            <Input id="pretensao" value={salary} onChange={(e) => setSalary(e.target.value)} placeholder="R$ 12.000" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="disponibilidade">Disponibilidade</Label>
            <select id="disponibilidade" value={availability} onChange={(e) => setAvailability(e.target.value)} className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none">
              <option value="">Não informar</option><option value="immediate">Imediata</option><option value="15_days">15 dias</option><option value="30_days">30 dias</option><option value="60_days">60 dias</option><option value="90_days">90 dias</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <Label htmlFor="locais">Localidades desejadas (separadas por vírgula)</Label>
            <Input id="locais" value={locations} onChange={(e) => setLocations(e.target.value)} placeholder="São Paulo, Remoto" />
          </div>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-label text-label-md text-light-on-surface">Modelo de trabalho</legend>
          <div className="flex flex-wrap gap-4">
            {WORK_MODELS.map((m) => (
              <label key={m} className="flex items-center gap-2 font-body text-body-md text-light-on-surface-variant">
                <Checkbox checked={workModels.includes(m)} onCheckedChange={() => toggle(workModels, setWorkModels, m)} />
                <span className="capitalize">{m}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-label text-label-md text-light-on-surface">Tipo de contrato</legend>
          <div className="flex flex-wrap gap-4">
            {CONTRACTS.map((c) => (
              <label key={c} className="flex items-center gap-2 font-body text-body-md text-light-on-surface-variant">
                <Checkbox checked={contracts.includes(c)} onCheckedChange={() => toggle(contracts, setContracts, c)} />
                <span className="uppercase">{c}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex items-center gap-2.5">
          <Checkbox id="relocate" checked={relocate} onCheckedChange={(v) => setRelocate(v === true)} />
          <Label htmlFor="relocate" className="font-body text-body-md font-normal text-light-on-surface">Aceito me mudar de cidade/estado</Label>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-light-outline-variant pt-4">
          <Button type="button" variant="outline">Descartar</Button>
          <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar preferências"}</Button>
        </div>
      </form>
    </div>
  );
}