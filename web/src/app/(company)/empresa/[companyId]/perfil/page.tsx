"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  getCompany,
  updateCompany,
  type CompanyDetail,
  type UpdateCompanyData,
} from "@/lib/company-api";

export default function PerfilEmpresaPage() {
  const params = useParams<{ companyId: string }>();
  const [company, setCompany] = React.useState<CompanyDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [tradeName, setTradeName] = React.useState("");
  const [legalName, setLegalName] = React.useState("");
  const [cnpj, setCnpj] = React.useState("");
  const [foundedYear, setFoundedYear] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [culture, setCulture] = React.useState("");
  const [logoUrl, setLogoUrl] = React.useState("");
  const [coverUrl, setCoverUrl] = React.useState("");
  const [primaryColor, setPrimaryColor] = React.useState("#0B1B33");
  const [website, setWebsite] = React.useState("");
  const [linkedinUrl, setLinkedinUrl] = React.useState("");
  const [instagramUrl, setInstagramUrl] = React.useState("");

  React.useEffect(() => {
    let active = true;

    (async () => {
      try {
        const c = await getCompany(params.companyId);
        if (!active) return;
        setCompany(c);
        setTradeName(c.tradeName ?? "");
        setLegalName(c.legalName ?? "");
        setCnpj(c.cnpj ?? "");
        setFoundedYear(c.foundedYear ? String(c.foundedYear) : "");
        setDescription(c.description ?? "");
        setCulture(c.culture ?? "");
        setLogoUrl(c.logoUrl ?? "");
        setCoverUrl(c.coverUrl ?? "");
        setPrimaryColor(c.primaryColor ?? "#0B1B33");
        setWebsite(c.website ?? "");
        setLinkedinUrl(c.linkedinUrl ?? "");
        setInstagramUrl(c.instagramUrl ?? "");
      } catch {
        if (active) toast.error("Não foi possível carregar o perfil da empresa.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [params.companyId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!company) return;
    setSaving(true);
    try {
      const year = foundedYear.trim() ? Number(foundedYear) : undefined;
      const payload: UpdateCompanyData = {
        tradeName: tradeName.trim(),
        legalName: legalName.trim(),
        cnpj: cnpj.trim() || undefined,
        foundedYear: year && Number.isFinite(year) ? year : undefined,
        description: description.trim() || undefined,
        culture: culture.trim() || undefined,
        logoUrl: logoUrl.trim() || undefined,
        coverUrl: coverUrl.trim() || undefined,
        primaryColor: primaryColor.trim() || undefined,
        website: website.trim() || undefined,
        linkedinUrl: linkedinUrl.trim() || undefined,
        instagramUrl: instagramUrl.trim() || undefined,
      };
      const updated = await updateCompany(company.id, payload);
      setCompany(updated);
      toast.success("Perfil da empresa salvo.");
    } catch {
      toast.error("Não foi possível salvar o perfil da empresa.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <CompanyLayout title="Perfil da empresa">
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-headline text-headline-md text-navy-900">Perfil e identidade da marca</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Esses dados aparecem na landing page pública e nas comunicações com candidatos.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href={`/empresa/${params.companyId}/locais`}
              className="font-label text-label-md text-bridge-700 hover:underline"
            >
              Endereços e unidades
            </Link>
            <Link
              href={`/empresa/${params.companyId}/configuracoes`}
              className="font-label text-label-md text-bridge-700 hover:underline"
            >
              Dados cadastrais avançados
            </Link>
          </div>
        </div>

        {loading ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando...</p>
        ) : !company ? (
          <p className="font-body text-body-md text-light-on-surface-variant">Empresa não encontrada.</p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
            <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <h3 className="font-headline text-headline-sm text-navy-900">Identidade visual</h3>
              <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="perfil-logo">URL do logotipo</Label>
                  <Input
                    id="perfil-logo"
                    type="url"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://.../logo.png"
                    disabled={saving}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="perfil-cover">URL da imagem de capa</Label>
                  <Input
                    id="perfil-cover"
                    type="url"
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder="https://.../capa.jpg"
                    disabled={saving}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="perfil-color">Cor primária</Label>
                  <div className="flex items-center gap-2">
                    <input
                      id="perfil-color"
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(primaryColor) ? primaryColor : "#0B1B33"}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      disabled={saving}
                      className="h-8 w-12 cursor-pointer rounded border border-light-outline bg-light-surface"
                    />
                    <Input
                      aria-label="Valor hexadecimal da cor primária"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      placeholder="#0B1B33"
                      disabled={saving}
                      className="font-mono"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="perfil-founded">Ano de fundação</Label>
                  <Input
                    id="perfil-founded"
                    type="number"
                    min={1800}
                    max={new Date().getFullYear()}
                    value={foundedYear}
                    onChange={(e) => setFoundedYear(e.target.value)}
                    placeholder="Ex.: 2018"
                    disabled={saving}
                  />
                </div>
              </div>

              {(logoUrl || coverUrl) && (
                <div
                  className="overflow-hidden rounded-md border border-light-outline-variant"
                  aria-label="Pré-visualização da identidade visual"
                >
                  <div
                    className="h-24 bg-light-surface-container bg-cover bg-center"
                    style={coverUrl ? { backgroundImage: `url(${coverUrl})` } : undefined}
                  />
                  <div className="flex items-center gap-3 p-3">
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logoUrl} alt="" className="h-10 w-10 rounded object-cover" />
                    ) : (
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded font-label text-label-sm text-white"
                        style={{ backgroundColor: primaryColor }}
                      >
                        {(tradeName || company.tradeName || "E").slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="font-title text-title-md text-navy-900">
                      {tradeName || company.tradeName}
                    </span>
                  </div>
                </div>
              )}
            </section>

            <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <h3 className="font-headline text-headline-sm text-navy-900">Sobre a empresa</h3>
              <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="perfil-trade">Nome fantasia</Label>
                  <Input
                    id="perfil-trade"
                    value={tradeName}
                    onChange={(e) => setTradeName(e.target.value)}
                    disabled={saving}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="perfil-legal">Razão social</Label>
                  <Input
                    id="perfil-legal"
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    disabled={saving}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="perfil-cnpj">CNPJ</Label>
                  <Input
                    id="perfil-cnpj"
                    value={cnpj}
                    onChange={(e) => setCnpj(e.target.value)}
                    placeholder="00.000.000/0000-00"
                    disabled={saving}
                    className="font-mono tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="perfil-site">Website</Label>
                  <Input
                    id="perfil-site"
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://suaempresa.com.br"
                    disabled={saving}
                  />
                </div>
                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <Label htmlFor="perfil-description">Descrição</Label>
                  <Textarea
                    id="perfil-description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="O que a sua empresa faz, mercado e diferenciais..."
                    disabled={saving}
                  />
                </div>
                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <Label htmlFor="perfil-culture">Cultura e valores</Label>
                  <Textarea
                    id="perfil-culture"
                    rows={3}
                    value={culture}
                    onChange={(e) => setCulture(e.target.value)}
                    placeholder="Como é trabalhar na sua empresa..."
                    disabled={saving}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="perfil-linkedin">LinkedIn</Label>
                  <Input
                    id="perfil-linkedin"
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/company/..."
                    disabled={saving}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="perfil-instagram">Instagram</Label>
                  <Input
                    id="perfil-instagram"
                    type="url"
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                    placeholder="https://instagram.com/..."
                    disabled={saving}
                  />
                </div>
              </div>
            </section>

            <div className="flex items-center justify-end gap-3">
              <Link
                href={`/empresa/${params.companyId}/inicio`}
                className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
              >
                Cancelar
              </Link>
              <Button type="submit" disabled={saving}>
                {saving ? "Salvando..." : "Salvar perfil"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </CompanyLayout>
  );
}
