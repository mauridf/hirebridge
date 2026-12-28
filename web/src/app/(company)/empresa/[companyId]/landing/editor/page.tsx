"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Save } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { LandingStatusBar } from "@/components/company/landing/landing-status-bar";
import { LandingPreview } from "@/components/company/landing/landing-preview";
import { BenefitsChipsInput } from "@/components/company/landing/benefits-chips-input";
import { LandingBlockSection } from "@/components/company/landing/landing-block-section";
import {
  getCompanyPage,
  upsertCompanyPage,
  publishCompanyPage,
  unpublishCompanyPage,
  getCompany,
  getPublicCompanyPage,
  loadLandingBlockConfig,
  saveLandingBlockConfig,
  type CompanyPageDetail,
  type CompanyDetail,
  type PublicCompanyPage,
} from "@/lib/company-api";

export default function EditorLandingPage() {
  const params = useParams<{ companyId: string }>();
  const [page, setPage] = React.useState<CompanyPageDetail | null>(null);
  const [company, setCompany] = React.useState<CompanyDetail | null>(null);
  const [publicData, setPublicData] = React.useState<PublicCompanyPage | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [publishing, setPublishing] = React.useState(false);

  // Form state
  const [headline, setHeadline] = React.useState("");
  const [subheadline, setSubheadline] = React.useState("");
  const [about, setAbout] = React.useState("");
  const [culture, setCulture] = React.useState("");
  const [benefits, setBenefits] = React.useState<string[]>([]);
  const [seoTitle, setSeoTitle] = React.useState("");
  const [seoDescription, setSeoDescription] = React.useState("");
  const [showTalentPoolAndMap, setShowTalentPoolAndMap] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      try {
        const [p, c] = await Promise.all([
          getCompanyPage(params.companyId),
          getCompany(params.companyId).catch(() => null),
        ]);
        setPage(p);
        setCompany(c);
        setHeadline(p.headline ?? "");
        setSubheadline(p.subheadline ?? "");
        setAbout(p.about ?? "");
        setCulture(p.culture ?? "");
        try {
          const b = JSON.parse(p.benefitsJson || "[]");
          setBenefits(Array.isArray(b) ? b : []);
        } catch {
          setBenefits([]);
        }
        try {
          const seo = JSON.parse(p.seoJson || "{}");
          setSeoTitle(seo.title ?? "");
          setSeoDescription(seo.description ?? "");
        } catch {
          // ignore
        }
        const cfg = loadLandingBlockConfig(params.companyId);
        setShowTalentPoolAndMap(cfg.showTalentPoolAndMap);

        // Preview ao vivo: busca dados públicos (se a página já foi publicada)
        if (p.slug && p.status === "published") {
          try {
            const pub = await getPublicCompanyPage(p.slug);
            setPublicData(pub);
          } catch {
            // preview usa dados locais se a página pública falhar
          }
        }
      } catch {
        toast.error("Não foi possível carregar a landing page.");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.companyId]);

  async function handleSave(e?: React.FormEvent) {
    e?.preventDefault();
    setSaving(true);
    try {
      await upsertCompanyPage(params.companyId, {
        headline,
        subheadline,
        about,
        culture,
        benefitsJson: JSON.stringify(benefits),
        seoJson: JSON.stringify({ title: seoTitle, description: seoDescription }),
      });
      saveLandingBlockConfig(params.companyId, { showTalentPoolAndMap });
      toast.success("Landing page salva.");
    } catch {
      toast.error("Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    setPublishing(true);
    try {
      await publishCompanyPage(params.companyId);
      toast.success("Landing page publicada!");
      // Atualiza o preview ao vivo
      if (page?.slug) {
        try {
          const pub = await getPublicCompanyPage(page.slug);
          setPublicData(pub);
        } catch {
          // ignore
        }
      }
    } catch {
      toast.error("Não foi possível publicar.");
    } finally {
      setPublishing(false);
    }
  }

  async function handleUnpublish() {
    setPublishing(true);
    try {
      await unpublishCompanyPage(params.companyId);
      toast.success("Landing page despublicada.");
    } catch {
      toast.error("Não foi possível despublicar.");
    } finally {
      setPublishing(false);
    }
  }

  if (loading) {
    return (
      <CompanyLayout title="Landing page">
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Carregando...
        </p>
      </CompanyLayout>
    );
  }

  const publicUrl = page?.slug
    ? `${typeof window !== "undefined" ? window.location.origin : "https://hirebridge.com.br"}/empresas/${page.slug}`
    : "https://hirebridge.com.br/e/—";

  const companyCityState = publicData?.company.location
    ? [publicData.company.location.city, publicData.company.location.state]
        .filter(Boolean)
        .join(", ")
    : undefined;

  const previewJobs = publicData?.jobs ?? [];

  return (
    <CompanyLayout title="Editor da landing page">
      <div className="flex flex-col gap-gutter-lg">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href={`/empresa/${params.companyId}/landing`}
              className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface"
            >
              <ArrowLeft className="h-4 w-4" /> Landing page
            </Link>
            <span className="text-light-on-surface-variant">/</span>
            <h2 className="font-headline text-title-lg text-navy-900">Editor</h2>
          </div>
        </div>

        {/* Barra de status + URL + publicar */}
        <LandingStatusBar
          slug={page?.slug}
          status={page?.status ?? "draft"}
          publicUrl={publicUrl}
          onPublish={handlePublish}
          onUnpublish={handleUnpublish}
          saving={publishing}
        />

        {/* Editor de blocos + Preview ao vivo */}
        <section className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
          {/* Coluna de edição */}
          <form
            onSubmit={handleSave}
            className="flex flex-col gap-4 lg:col-span-6"
          >
            <LandingBlockSection number={1} title="Cabeçalho (Hero)" badge="Visível">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="hero-titulo">Título principal</Label>
                <Input
                  id="hero-titulo"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Ex.: Construa o futuro com a gente"
                  disabled={saving}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="hero-sub">Subtítulo</Label>
                <Input
                  id="hero-sub"
                  value={subheadline}
                  onChange={(e) => setSubheadline(e.target.value)}
                  placeholder="Ex.: Tecnologia que conecta pessoas e resultados em escala."
                  disabled={saving}
                />
              </div>
            </LandingBlockSection>

            <LandingBlockSection number={2} title="Sobre a empresa" badge="Visível">
              <Textarea
                aria-label="Texto sobre a empresa"
                rows={3}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                disabled={saving}
              />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="culture">Cultura</Label>
                <Textarea
                  id="culture"
                  rows={2}
                  value={culture}
                  onChange={(e) => setCulture(e.target.value)}
                  disabled={saving}
                />
              </div>
            </LandingBlockSection>

            <LandingBlockSection
              number={3}
              title="Benefícios destacados"
              badge={`${benefits.length} itens`}
            >
              <BenefitsChipsInput
                benefits={benefits}
                onChange={setBenefits}
                disabled={saving}
              />
            </LandingBlockSection>

            <LandingBlockSection
              number={4}
              title="Banco de talentos & Mapa"
              badge={showTalentPoolAndMap ? "Visível" : "Oculto"}
            >
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={showTalentPoolAndMap}
                  onChange={(e) => setShowTalentPoolAndMap(e.target.checked)}
                  disabled={saving}
                  className="h-5 w-5 rounded border-light-outline text-bridge-500 focus:ring-bridge-500"
                />
                <span className="font-body text-body-md text-light-on-surface">
                  Exibir banco de talentos e mapa na landing page
                </span>
              </label>
            </LandingBlockSection>

            {/* SEO */}
            <LandingBlockSection number={5} title="SEO" badge="Opcional">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="seoTitle">Título (SEO)</Label>
                <Input
                  id="seoTitle"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder="Ex.: Carreiras na Acme Tecnologia"
                  disabled={saving}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="seoDescription">Descrição (SEO)</Label>
                <Textarea
                  id="seoDescription"
                  rows={2}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  placeholder="Ex.: Venha trabalhar na Acme Tecnologia."
                  disabled={saving}
                />
              </div>
            </LandingBlockSection>

            <footer className="flex items-center justify-end gap-3">
              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? "Salvando..." : "Salvar alterações"}
              </Button>
            </footer>
          </form>

          {/* Preview ao vivo */}
          <LandingPreview
            headline={headline}
            subheadline={subheadline}
            about={about}
            benefits={benefits}
            companyName={company?.tradeName ?? "Sua empresa"}
            companyCityState={companyCityState}
            jobs={previewJobs}
            showTalentPoolAndMap={showTalentPoolAndMap}
          />
        </section>
      </div>
    </CompanyLayout>
  );
}