"use client";

import * as React from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { ProfileHeader } from "@/components/candidate/profile-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ApiException } from "@/lib/api";
import {
  getProfile,
  getMe,
  updateMe,
  updatePersonalData,
  updatePreferences,
  recalculateCompleteness,
  formatSalaryCents,
  parseSalaryToCents,
  type CandidateProfile,
  type MeProfile,
} from "@/lib/candidate-api";

interface PersonalFormState {
  headline: string;
  summary: string;
  birthDate: string;
  pronouns: string;
  zipcode: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  state: string;
  country: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  websiteUrl: string;
  desiredSalary: string;
  phone: string;
}

const EMPTY_FORM: PersonalFormState = {
  headline: "",
  summary: "",
  birthDate: "",
  pronouns: "",
  zipcode: "",
  street: "",
  number: "",
  complement: "",
  district: "",
  city: "",
  state: "",
  country: "BR",
  linkedinUrl: "",
  githubUrl: "",
  portfolioUrl: "",
  websiteUrl: "",
  desiredSalary: "",
  phone: "",
};

function formFromProfile(profile: CandidateProfile, me: MeProfile | null): PersonalFormState {
  return {
    headline: profile.headline ?? "",
    summary: profile.summary ?? "",
    birthDate: profile.birthDate ? profile.birthDate.slice(0, 10) : "",
    pronouns: profile.pronouns ?? "",
    zipcode: profile.zipcode ?? "",
    street: profile.street ?? "",
    number: profile.number ?? "",
    complement: profile.complement ?? "",
    district: profile.district ?? "",
    city: profile.city ?? "",
    state: profile.state ?? "",
    country: profile.country ?? "BR",
    linkedinUrl: profile.linkedinUrl ?? "",
    githubUrl: profile.githubUrl ?? "",
    portfolioUrl: profile.portfolioUrl ?? "",
    websiteUrl: profile.websiteUrl ?? "",
    desiredSalary: profile.desiredSalaryCents ? formatSalaryCents(profile.desiredSalaryCents) : "",
    phone: me?.phoneE164 ?? "",
  };
}

function errorDetail(err: unknown): string | null {
  return err instanceof ApiException ? err.error.detail ?? err.error.title : null;
}

export default function PerfilPage() {
  const { user } = useAuth();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);
  const [me, setMe] = React.useState<MeProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [form, setForm] = React.useState<PersonalFormState>(EMPTY_FORM);

  const load = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [p, m] = await Promise.all([getProfile(), getMe().catch(() => null)]);
      setProfile(p);
      setMe(m);
      setForm(formFromProfile(p, m));
    } catch {
      setLoadError("Não foi possível carregar o perfil.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  function setField<K extends keyof PersonalFormState>(key: K, value: PersonalFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleDiscard() {
    if (!profile) return;
    setForm(formFromProfile(profile, me));
    toast.info("Alterações descartadas.");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    if (form.state.trim() && form.state.trim().length !== 2) {
      toast.error("O estado (UF) deve ter 2 letras.");
      return;
    }
    setSaving(true);
    try {
      await updatePersonalData({
        headline: form.headline.trim() || undefined,
        summary: form.summary.trim() || undefined,
        birthDate: form.birthDate || undefined,
        pronouns: form.pronouns.trim() || undefined,
        zipcode: form.zipcode.trim() || undefined,
        street: form.street.trim() || undefined,
        number: form.number.trim() || undefined,
        complement: form.complement.trim() || undefined,
        district: form.district.trim() || undefined,
        city: form.city.trim() || undefined,
        state: form.state.trim().toUpperCase() || undefined,
        country: form.country.trim() || undefined,
        linkedinUrl: form.linkedinUrl.trim() || undefined,
        githubUrl: form.githubUrl.trim() || undefined,
        portfolioUrl: form.portfolioUrl.trim() || undefined,
        websiteUrl: form.websiteUrl.trim() || undefined,
      });

      // A pretensão salarial não faz parte do UpdatePersonalDataRequest:
      // persistimos via /preferences preservando as demais preferências.
      const salaryCents = parseSalaryToCents(form.desiredSalary);
      await updatePreferences({
        desiredRole: profile.desiredRole,
        desiredSeniority: profile.desiredSeniority,
        desiredSalaryCents: salaryCents,
        availability: profile.availability,
        willingToRelocate: profile.willingToRelocate,
      });

      // Telefone fica no usuário (PATCH /api/v1/me).
      const phoneNormalized = form.phone.trim();
      if (phoneNormalized !== (me?.phoneE164 ?? "")) {
        await updateMe({ phoneE164: phoneNormalized || undefined });
      }

      await recalculateCompleteness();
      await load();
      toast.success("Perfil atualizado.");
    } catch (err) {
      toast.error(errorDetail(err) ?? "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  if (loading && !profile) {
    return <p className="font-body text-body-sm text-light-on-surface-variant">Carregando perfil...</p>;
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

  const displayName = me?.fullName ?? user?.fullName ?? "Candidato";
  const displayEmail = me?.email ?? user?.email ?? "";

  return (
    <div className="flex flex-col gap-gutter-lg">
      <ProfileHeader profile={profile} fullName={displayName} />

      <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div>
          <h2 className="font-headline text-headline-sm text-navy-900">Dados pessoais</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Essas informações aparecem no seu perfil e alimentam o currículo gerado automaticamente.
          </p>
        </div>

        <section className="flex flex-col gap-gutter-md border-t border-light-outline-variant pt-4">
          <h3 className="font-label text-label-lg text-navy-900">Conta</h3>
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nome-completo" className="font-label text-label-md text-light-on-surface">
                Nome completo
              </Label>
              <Input id="nome-completo" value={displayName} readOnly aria-readonly="true" className="bg-light-surface-container-low text-light-on-surface-variant" />
              <p className="font-body text-body-sm text-light-on-surface-variant">Gerenciado pela sua conta.</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email-conta" className="font-label text-label-md text-light-on-surface">
                E-mail
              </Label>
              <Input id="email-conta" value={displayEmail} readOnly aria-readonly="true" className="bg-light-surface-container-low text-light-on-surface-variant" />
              <p className="font-body text-body-sm text-light-on-surface-variant">Para alterar o e-mail de acesso, fale com o suporte.</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="telefone" className="font-label text-label-md text-light-on-surface">
                Telefone / WhatsApp
              </Label>
              <Input
                id="telefone"
                type="tel"
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
                placeholder="+5511999990000"
              />
              <p className="font-body text-body-sm text-light-on-surface-variant">Use o formato internacional: +55 DDD número.</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pronomes" className="font-label text-label-md text-light-on-surface">
                Pronomes
              </Label>
              <Input
                id="pronomes"
                value={form.pronouns}
                onChange={(e) => setField("pronouns", e.target.value)}
                placeholder="Ex.: ela/dela, ele/dele"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nascimento" className="font-label text-label-md text-light-on-surface">
                Data de nascimento
              </Label>
              <Input
                id="nascimento"
                type="date"
                value={form.birthDate}
                onChange={(e) => setField("birthDate", e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md border-t border-light-outline-variant pt-4">
          <h3 className="font-label text-label-lg text-navy-900">Perfil profissional</h3>
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="headline" className="font-label text-label-md text-light-on-surface">
                Título profissional
              </Label>
              <Input
                id="headline"
                value={form.headline}
                onChange={(e) => setField("headline", e.target.value)}
                placeholder="Ex.: Desenvolvedora Backend .NET Pleno"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pretensao" className="font-label text-label-md text-light-on-surface">
                Pretensão mensal (CLT)
              </Label>
              <Input
                id="pretensao"
                value={form.desiredSalary}
                onChange={(e) => setField("desiredSalary", e.target.value)}
                placeholder="R$ 12.000"
                inputMode="numeric"
              />
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Sincronizada com suas preferências de vaga.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="resumo" className="font-label text-label-md text-light-on-surface">
              Resumo profissional
            </Label>
            <Textarea
              id="resumo"
              rows={4}
              value={form.summary}
              onChange={(e) => setField("summary", e.target.value)}
              placeholder="Conte sua trajetória, principais tecnologias e resultados."
            />
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md border-t border-light-outline-variant pt-4">
          <h3 className="font-label text-label-lg text-navy-900">Endereço</h3>
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cep" className="font-label text-label-md text-light-on-surface">
                CEP
              </Label>
              <Input
                id="cep"
                value={form.zipcode}
                onChange={(e) => setField("zipcode", e.target.value)}
                placeholder="01310-100"
                maxLength={9}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="rua" className="font-label text-label-md text-light-on-surface">
                Rua / Logradouro
              </Label>
              <Input id="rua" value={form.street} onChange={(e) => setField("street", e.target.value)} placeholder="Av. Paulista" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="numero" className="font-label text-label-md text-light-on-surface">
                Número
              </Label>
              <Input id="numero" value={form.number} onChange={(e) => setField("number", e.target.value)} placeholder="1000" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="complemento" className="font-label text-label-md text-light-on-surface">
                Complemento
              </Label>
              <Input
                id="complemento"
                value={form.complement}
                onChange={(e) => setField("complement", e.target.value)}
                placeholder="Apto 42"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="bairro" className="font-label text-label-md text-light-on-surface">
                Bairro
              </Label>
              <Input id="bairro" value={form.district} onChange={(e) => setField("district", e.target.value)} placeholder="Bela Vista" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cidade" className="font-label text-label-md text-light-on-surface">
                Cidade
              </Label>
              <Input id="cidade" value={form.city} onChange={(e) => setField("city", e.target.value)} placeholder="São Paulo" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="estado" className="font-label text-label-md text-light-on-surface">
                Estado (UF)
              </Label>
              <Input
                id="estado"
                value={form.state}
                onChange={(e) => setField("state", e.target.value.toUpperCase().slice(0, 2))}
                placeholder="SP"
                maxLength={2}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pais" className="font-label text-label-md text-light-on-surface">
                País
              </Label>
              <Input id="pais" value={form.country} onChange={(e) => setField("country", e.target.value)} placeholder="BR" />
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-md border-t border-light-outline-variant pt-4">
          <h3 className="font-label text-label-lg text-navy-900">Links</h3>
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="linkedin" className="font-label text-label-md text-light-on-surface">
                LinkedIn
              </Label>
              <Input
                id="linkedin"
                value={form.linkedinUrl}
                onChange={(e) => setField("linkedinUrl", e.target.value)}
                placeholder="https://linkedin.com/in/..."
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="github" className="font-label text-label-md text-light-on-surface">
                GitHub
              </Label>
              <Input
                id="github"
                value={form.githubUrl}
                onChange={(e) => setField("githubUrl", e.target.value)}
                placeholder="https://github.com/..."
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="portfolio" className="font-label text-label-md text-light-on-surface">
                Portfólio
              </Label>
              <Input
                id="portfolio"
                value={form.portfolioUrl}
                onChange={(e) => setField("portfolioUrl", e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="website" className="font-label text-label-md text-light-on-surface">
                Site pessoal
              </Label>
              <Input
                id="website"
                value={form.websiteUrl}
                onChange={(e) => setField("websiteUrl", e.target.value)}
                placeholder="https://..."
              />
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3 border-t border-light-outline-variant pt-4">
          <Button type="button" variant="outline" onClick={handleDiscard} disabled={saving}>
            Descartar
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Salvando..." : "Salvar alterações"}
          </Button>
        </div>
      </form>
    </div>
  );
}
