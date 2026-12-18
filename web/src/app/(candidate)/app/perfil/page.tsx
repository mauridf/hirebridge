"use client";

import * as React from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { ProfileHeader } from "@/components/candidate/profile-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  getProfile,
  updatePersonalData,
  recalculateCompleteness,
  formatSalaryCents,
  type CandidateProfile,
} from "@/lib/candidate-api";

export default function PerfilPage() {
  const { user } = useAuth();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [headline, setHeadline] = React.useState("");
  const [summary, setSummary] = React.useState("");
  const [city, setCity] = React.useState("");
  const [state, setState] = React.useState("");
  const [linkedinUrl, setLinkedinUrl] = React.useState("");
  const [githubUrl, setGithubUrl] = React.useState("");
  const [desiredSalary, setDesiredSalary] = React.useState("");

  React.useEffect(() => {
    (async () => {
      try {
        const p = await getProfile();
        setProfile(p);
        setHeadline(p.headline ?? "");
        setSummary(p.summary ?? "");
        setCity(p.city ?? "");
        setState(p.state ?? "");
        setLinkedinUrl(p.linkedinUrl ?? "");
        setGithubUrl(p.githubUrl ?? "");
        setDesiredSalary(p.desiredSalaryCents ? formatSalaryCents(p.desiredSalaryCents) : "");
      } catch {
        toast.error("Não foi possível carregar o perfil.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updatePersonalData({
        headline,
        summary,
        city,
        state,
        linkedinUrl,
        githubUrl,
        country: "BR",
      });
      await recalculateCompleteness();
      const p = await getProfile();
      setProfile(p);
      toast.success("Perfil atualizado.");
    } catch {
      toast.error("Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !profile) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando perfil...</p>;
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <ProfileHeader profile={profile} fullName={user?.fullName ?? "Candidato"} />

      <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="headline" className="font-label text-label-md text-light-on-surface">Título profissional</Label>
            <Input id="headline" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Ex.: Desenvolvedora Backend .NET Pleno" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="linkedin" className="font-label text-label-md text-light-on-surface">LinkedIn</Label>
            <Input id="linkedin" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} placeholder="https://linkedin.com/in/..." />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="github" className="font-label text-label-md text-light-on-surface">GitHub</Label>
            <Input id="github" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="https://github.com/..." />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cidade" className="font-label text-label-md text-light-on-surface">Cidade</Label>
            <Input id="cidade" value={city} onChange={(e) => setCity(e.target.value)} placeholder="São Paulo" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="estado" className="font-label text-label-md text-light-on-surface">Estado (UF)</Label>
            <Input id="estado" value={state} onChange={(e) => setState(e.target.value.toUpperCase().slice(0, 2))} placeholder="SP" maxLength={2} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pretensao" className="font-label text-label-md text-light-on-surface">Pretensão mensal (CLT)</Label>
            <Input id="pretensao" value={desiredSalary} onChange={(e) => setDesiredSalary(e.target.value)} placeholder="R$ 12.000" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="resumo" className="font-label text-label-md text-light-on-surface">Resumo profissional</Label>
          <Textarea id="resumo" rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Conte sua trajetória, principais tecnologias e resultados." />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-light-outline-variant pt-4">
          <Button type="button" variant="outline" onClick={() => window.location.reload()}>Descartar</Button>
          <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar alterações"}</Button>
        </div>
      </form>
    </div>
  );
}