"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Eye, Save, Send } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  getCompanyPage,
  upsertCompanyPage,
  publishCompanyPage,
  unpublishCompanyPage,
  type CompanyPageDetail,
} from "@/lib/company-api";

export default function EditorLandingPage() {
  const params = useParams<{ companyId: string }>();
  const [page, setPage] = React.useState<CompanyPageDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [headline, setHeadline] = React.useState("");
  const [subheadline, setSubheadline] = React.useState("");
  const [about, setAbout] = React.useState("");
  const [culture, setCulture] = React.useState("");
  const [benefits, setBenefits] = React.useState("");
  const [seoTitle, setSeoTitle] = React.useState("");
  const [seoDescription, setSeoDescription] = React.useState("");

  React.useEffect(() => {
    (async () => {
      try {
        const p = await getCompanyPage(params.companyId);
        setPage(p);
        setHeadline(p.headline ?? "");
        setSubheadline(p.subheadline ?? "");
        setAbout(p.about ?? "");
        setCulture(p.culture ?? "");
        try {
          const b = JSON.parse(p.benefitsJson || "[]");
          setBenefits(Array.isArray(b) ? b.join("\n") : "");
        } catch { setBenefits(""); }
        try {
          const seo = JSON.parse(p.seoJson || "{}");
          setSeoTitle(seo.title ?? "");
          setSeoDescription(seo.description ?? "");
        } catch { /* ignore */ }
      } catch {
        toast.error("Não foi possível carregar a landing page.");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.companyId]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertCompanyPage(params.companyId, {
        headline,
        subheadline,
        about,
        culture,
        benefitsJson: JSON.stringify(benefits.split("\n").filter(Boolean)),
        seoJson: JSON.stringify({ title: seoTitle, description: seoDescription }),
      });
      toast.success("Landing page salva.");
    } catch {
      toast.error("Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    try {
      await publishCompanyPage(params.companyId);
      toast.success("Landing page publicada!");
    } catch {
      toast.error("Não foi possível publicar.");
    }
  }

  async function handleUnpublish() {
    try {
      await unpublishCompanyPage(params.companyId);
      toast.success("Landing page despublicada.");
    } catch {
      toast.error("Não foi possível despublicar.");
    }
  }

  if (loading) {
    return <p className="p-gutter-xl font-body text-body-sm text-light-on-surface-variant">Carregando...</p>;
  }

  return (
    <CompanyLayout title="Landing page">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href={`/empresa/${params.companyId}/landing`} className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
              <ArrowLeft className="h-4 w-4" /> Landing page
            </Link>
            <span className="text-light-on-surface-variant">/</span>
            <h2 className="font-headline text-title-lg text-navy-900">Editor</h2>
            {page && <span className={`rounded-full px-2.5 py-0.5 font-label text-label-sm ${page.status === "published" ? "bg-success-bg text-light-on-surface" : "bg-light-surface-container text-light-on-surface-variant"}`}>{page.status === "published" ? "Publicada" : "Rascunho"}</span>}
          </div>
          <div className="flex items-center gap-2">
            {page?.slug && (
              <Link href={`/empresas/${page.slug}`} target="_blank" className="inline-flex items-center gap-1.5 rounded border border-light-outline bg-light-surface px-3.5 py-2 font-label text-label-md text-light-on-surface hover:bg-light-surface-container">
                <Eye className="h-4 w-4" /> Ver página
              </Link>
            )}
            {page?.status === "published" ? (
              <Button type="button" variant="outline" onClick={handleUnpublish}>Despublicar</Button>
            ) : (
              <Button type="button" onClick={handlePublish}><Send className="h-4 w-4" /> Publicar</Button>
            )}
          </div>
        </div>

        <form onSubmit={handleSave} className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
          <h3 className="border-b border-light-outline-variant pb-4 font-headline text-headline-md text-navy-900">Conteúdo da landing page</h3>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="headline">Headline</Label>
            <Input id="headline" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Ex.: Construa o futuro com a gente" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="subheadline">Subheadline</Label>
            <Input id="subheadline" value={subheadline} onChange={(e) => setSubheadline(e.target.value)} placeholder="Ex.: Tecnologia que conecta pessoas e resultados." />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="about">Sobre a empresa</Label>
            <Textarea id="about" rows={3} value={about} onChange={(e) => setAbout(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="culture">Cultura</Label>
            <Textarea id="culture" rows={3} value={culture} onChange={(e) => setCulture(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="benefits">Benefícios (um por linha)</Label>
            <Textarea id="benefits" rows={4} value={benefits} onChange={(e) => setBenefits(e.target.value)} placeholder="Vale-refeição&#10;Plano de saúde&#10;Home office" />
          </div>

          <div className="border-t border-light-outline-variant pt-4">
            <h4 className="mb-3 font-headline text-headline-sm text-navy-900">SEO</h4>
            <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="seoTitle">Título (SEO)</Label>
                <Input id="seoTitle" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} placeholder="Ex.: Carreiras na Acme Tecnologia" />
              </div>
              <div className="flex flex-col gap-1.5 md:col-span-2">
                <Label htmlFor="seoDescription">Descrição (SEO)</Label>
                <Textarea id="seoDescription" rows={2} value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} placeholder="Ex.: Venha trabalhar na Acme Tecnologia." />
              </div>
            </div>
          </div>

          <footer className="flex items-center justify-end gap-3 border-t border-light-outline-variant pt-4">
            <Button type="submit" disabled={saving}><Save className="h-4 w-4" /> {saving ? "Salvando..." : "Salvar"}</Button>
          </footer>
        </form>
      </div>
    </CompanyLayout>
  );
}