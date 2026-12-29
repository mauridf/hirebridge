"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { ProfileHeader } from "@/components/candidate/profile-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ApiException } from "@/lib/api";
import {
  getProfile,
  updatePreferences,
  setCandidatePreference,
  recalculateCompleteness,
  formatSalaryCents,
  parseSalaryToCents,
  type CandidateProfile,
} from "@/lib/candidate-api";

const WORK_MODELS = [
  { value: "remote", label: "Remoto" },
  { value: "hybrid", label: "Híbrido" },
  { value: "onsite", label: "Presencial" },
];

const CONTRACTS = [
  { value: "clt", label: "CLT" },
  { value: "pj", label: "PJ" },
  { value: "internship", label: "Estágio" },
  { value: "temporary", label: "Temporário" },
  { value: "freelance", label: "Freelance" },
];

/** Valores aceitos pelo enum Availability do backend (Enum.TryParse). */
const AVAILABILITY_OPTIONS = [
  { value: "", label: "Não informar" },
  { value: "immediate", label: "Imediata" },
  { value: "fifteendays", label: "15 dias" },
  { value: "thirtydays", label: "30 dias" },
  { value: "sixtydays", label: "60 dias" },
  { value: "ninetydays", label: "90 dias" },
];

const LEGACY_AVAILABILITY: Record<string, string> = {
  "15_days": "fifteendays",
  "30_days": "thirtydays",
  "60_days": "sixtydays",
  "90_days": "ninetydays",
};

function normalizeAvailability(value?: string | null): string {
  if (!value) return "";
  const lower = value.toLowerCase();
  return LEGACY_AVAILABILITY[lower] ?? lower.replace(/[^a-z]/g, "");
}

function errorDetail(err: unknown): string | null {
  return err instanceof ApiException ? err.error.detail ?? err.error.title : null;
}

export default function PreferenciasPage() {
  const { user } = useAuth();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [desiredRole, setDesiredRole] = React.useState("");
  const [desiredSeniority, setDesiredSeniority] = React.useState("");
  const [salary, setSalary] = React.useState("");
  const [availability, setAvailability] = React.useState("");
  const [relocate, setRelocate] = React.useState(false);
  const [workModels, setWorkModels] = React.useState<string[]>([]);
  const [contracts, setContracts] = React.useState<string[]>([]);
  const [locations, setLocations] = React.useState("");

  const applyProfileToForm = React.useCallback((p: CandidateProfile) => {
    setDesiredRole(p.desiredRole ?? "");
    setDesiredSeniority(p.desiredSeniority ?? "");
    setSalary(p.desiredSalaryCents ? formatSalaryCents(p.desiredSalaryCents) : "");
    setAvailability(normalizeAvailability(p.availability ?? p.preferences?.availability));
    setRelocate(p.willingToRelocate);
    setWorkModels(p.preferences?.desiredWorkModels ?? []);
    setContracts(p.preferences?.desiredContracts ?? []);
    setLocations((p.preferences?.desiredLocations ?? []).join(", "));
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const p = await getProfile();
      setProfile(p);
      applyProfileToForm(p);
    } catch {
      setLoadError("Não foi possível carregar o perfil.");
    } finally {
      setLoading(false);
    }
  }, [applyProfileToForm]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  function toggle(list: string[], setList: (v: string[]) => void, value: string) {
    setList(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  }

  function handleDiscard() {
    if (!profile) return;
    applyProfileToForm(profile);
    toast.info("Alterações descartadas.");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const salaryCents = parseSalaryToCents(salary);
      await updatePreferences({
        desiredRole: desiredRole.trim() || undefined,
        desiredSeniority: desiredSeniority || undefined,
        desiredSalaryCents: salaryCents,
        availability: availability || undefined,
        willingToRelocate: relocate,
      });
      await setCandidatePreference({
        desiredTitles: desiredRole.trim() ? [desiredRole.trim()] : [],
        desiredLocations: locations
          ? locations
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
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
      applyProfileToForm(p);
      toast.success("Preferências salvas.");
    } catch (err) {
      toast.error(errorDetail(err) ?? "Não foi possível salvar as preferências.");
    } finally {
      setSaving(false);
    }
  }

  if (loading && !profile) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  if (loadError || !profile) {
    return (
      <div className="flex flex-col gap-3 rounded-md border border-danger bg-light-surface p-gutter-lg">
        <p className="font-body text-body-md text-light-on-surface">{loadError ?? "Não foi possível carregar o perfil."}</p>
        <div>
          <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
            Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <ProfileHeader profile={profile} fullName={user?.fullName ?? "Candidato"} />

      <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div>
          <h2 className="font-headline text-headline-sm text-navy-900">Preferências de vaga</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Usadas para recomendar vagas e calcular o match explicável.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cargo">Cargo desejado</Label>
            <Input
              id="cargo"
              value={desiredRole}
              onChange={(e) => setDesiredRole(e.target.value)}
              placeholder="Ex.: Desenvolvedora Backend .NET"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="senioridade">Senioridade</Label>
            <select
              id="senioridade"
              value={desiredSeniority}
              onChange={(e) => setDesiredSeniority(e.target.value)}
              className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none"
            >
              <option value="">Qualquer</option>
              <option value="estagio">Estágio</option>
              <option value="junior">Júnior</option>
              <option value="pleno">Pleno</option>
              <option value="senior">Sênior</option>
              <option value="especialista">Especialista</option>
              <option value="lideranca">Liderança</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pretensao">Pretensão mensal (CLT)</Label>
            <Input
              id="pretensao"
              value={salary}
              onChange={(e) => setSalary(e.target.value)}
              placeholder="R$ 12.000"
              inputMode="numeric"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="disponibilidade">Momento de busca (disponibilidade)</Label>
            <select
              id="disponibilidade"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="rounded border border-light-outline bg-light-surface px-3.5 py-2.5 font-body text-body-md focus:border-bridge-500 focus:outline-none"
            >
              {AVAILABILITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5 md:col-span-2">
            <Label htmlFor="locais">Localidades desejadas (separadas por vírgula)</Label>
            <Input
              id="locais"
              value={locations}
              onChange={(e) => setLocations(e.target.value)}
              placeholder="São Paulo, Remoto"
            />
          </div>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-label text-label-md text-light-on-surface">Modelo de trabalho</legend>
          <div className="flex flex-wrap gap-4">
            {WORK_MODELS.map((m) => (
              <label key={m.value} className="flex items-center gap-2 font-body text-body-md text-light-on-surface-variant">
                <Checkbox checked={workModels.includes(m.value)} onCheckedChange={() => toggle(workModels, setWorkModels, m.value)} />
                <span>{m.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-label text-label-md text-light-on-surface">Tipo de contrato</legend>
          <div className="flex flex-wrap gap-4">
            {CONTRACTS.map((c) => (
              <label key={c.value} className="flex items-center gap-2 font-body text-body-md text-light-on-surface-variant">
                <Checkbox checked={contracts.includes(c.value)} onCheckedChange={() => toggle(contracts, setContracts, c.value)} />
                <span>{c.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex items-center gap-2.5">
          <Checkbox id="relocate" checked={relocate} onCheckedChange={(v) => setRelocate(v === true)} />
          <Label htmlFor="relocate" className="font-body text-body-md font-normal text-light-on-surface">
            Aceito me mudar de cidade/estado
          </Label>
        </div>

        <p className="rounded border border-light-outline-variant bg-light-surface-container-low p-3 font-body text-body-sm text-light-on-surface-variant">
          A opção &ldquo;Exibir no Banco de Talentos&rdquo; é controlada pelo consentimento{" "}
          <strong className="text-light-on-surface">Perfil visível para empresas verificadas</strong> em{" "}
          <Link href="/app/privacidade" className="text-bridge-700 hover:underline">
            Privacidade e dados
          </Link>
          .
        </p>

        <div className="flex items-center justify-end gap-3 border-t border-light-outline-variant pt-4">
          <Button type="button" variant="outline" onClick={handleDiscard} disabled={saving}>
            Descartar
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Salvando..." : "Salvar preferências"}
          </Button>
        </div>
      </form>
    </div>
  );
}
