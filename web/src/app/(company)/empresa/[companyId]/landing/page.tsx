"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  Pencil,
  Send,
  Undo2,
} from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";
import { Button, buttonVariants } from "@/components/ui/button";
import { ApiException } from "@/lib/api";
import {
  getCompany,
  getCompanyPage,
  getPublicCompanyPage,
  publishCompanyPage,
  unpublishCompanyPage,
  isLandingSectionEnabled,
  parseLandingSections,
  LANDING_TALENT_POOL_SECTION,
  type CompanyDetail,
  type CompanyPageDetail,
  type PublicCompanyPage,
} from "@/lib/company-api";

interface BlockSummary {
  label: string;
  description: string;
  visible: boolean;
}

export default function LandingOverviewPage() {
  const params = useParams<{ companyId: string }>();
  const [page, setPage] = React.useState<CompanyPageDetail | null>(null);
  const [company, setCompany] = React.useState<CompanyDetail | null>(null);
  const [publicData, setPublicData] = React.useState<PublicCompanyPage | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [notFound, setNotFound] = React.useState(false);
  const [acting, setActing] = React.useState(false);
  const [origin] = React.useState(() =>
    typeof window !== "undefined" ? window.location.origin : ""
  );

  const load = React.useCallback(async () => {
    try {
      const [c, p] = await Promise.all([
        getCompany(params.companyId).catch(() => null),
        getCompanyPage(params.companyId),
      ]);
      setCompany(c);
      setPage(p);
      setNotFound(false);
      if (p.status === "published" && p.slug) {
        const pub = await getPublicCompanyPage(p.slug).catch(() => null);
        setPublicData(pub);
      } else {
        setPublicData(null);
      }
    } catch (err) {
      if (err instanceof ApiException && err.error.status === 404) {
        setNotFound(true);
        setPage(null);
        // ainda tenta carregar a empresa para exibir o slug
        const c = await getCompany(params.companyId).catch(() => null);
        setCompany(c);
      } else {
        toast.error("Não foi possível carregar a landing page.");
      }
    } finally {
      setLoading(false);
    }
  }, [params.companyId]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [c, p] = await Promise.all([
          getCompany(params.companyId).catch(() => null),
          getCompanyPage(params.companyId),
        ]);
        if (!active) return;
        setCompany(c);
        setPage(p);
        setNotFound(false);
        if (p.status === "published" && p.slug) {
          const pub = await getPublicCompanyPage(p.slug).catch(() => null);
          if (active) setPublicData(pub);
        } else if (active) {
          setPublicData(null);
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiException && err.error.status === 404) {
          setNotFound(true);
          setPage(null);
          const c = await getCompany(params.companyId).catch(() => null);
          if (active) setCompany(c);
        } else {
          toast.error("Não foi possível carregar a landing page.");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.companyId]);

  async function handlePublish() {
    setActing(true);
    try {
      await publishCompanyPage(params.companyId);
      toast.success("Landing page publicada!");
      await load();
    } catch {
      toast.error("Não foi possível publicar a landing page.");
    } finally {
      setActing(false);
    }
  }

  async function handleUnpublish() {
    if (!window.confirm("Despublicar a landing page? Ela deixará de ficar acessível publicamente.")) return;
    setActing(true);
    try {
      await unpublishCompanyPage(params.companyId);
      toast.success("Landing page despublicada.");
      await load();
    } catch {
      toast.error("Não foi possível despublicar a landing page.");
    } finally {
      setActing(false);
    }
  }

  const slug = page?.slug || company?.slug || "";
  const publicUrl = slug ? `${origin || "https://hirebridge.com.br"}/empresas/${slug}` : "";
  const isPublished = page?.status === "published";

  function copyLink() {
    if (!publicUrl) return;
    navigator.clipboard.writeText(publicUrl).then(
      () => toast.success("Link copiado."),
      () => toast.error("Não foi possível copiar o link.")
    );
  }

  let blocks: BlockSummary[] = [];
  if (page) {
    let benefitsCount = 0;
    try {
      const parsed = JSON.parse(page.benefitsJson || "[]");
      benefitsCount = Array.isArray(parsed) ? parsed.length : 0;
    } catch {
      benefitsCount = 0;
    }
    const sections = parseLandingSections(page.sectionsJson);
    blocks = [
      { label: "Cabeçalho (Hero)", description: page.headline || "Título principal não definido", visible: true },
      { label: "Sobre a empresa", description: page.about ? "Texto preenchido" : "Sem texto sobre a empresa", visible: true },
      { label: "Cultura", description: page.culture ? "Texto preenchido" : "Sem texto de cultura", visible: true },
      { label: "Benefícios", description: `${benefitsCount} benefício(s) cadastrado(s)`, visible: true },
      {
        label: "Banco de talentos & Mapa",
        description: "Bloco da seção de talentos e localização",
        visible: isLandingSectionEnabled(page.sectionsJson, LANDING_TALENT_POOL_SECTION, true),
      },
      {
        label: "SEO",
        description: page.seoJson && page.seoJson !== "{}" ? "Metadados configurados" : "Sem metadados de SEO",
        visible: true,
      },
    ];
    if (sections.length > 0) {
      for (const s of sections) {
        if (s.type === LANDING_TALENT_POOL_SECTION) continue;
        if (!blocks.some((b) => b.label.toLowerCase().includes(s.type))) {
          blocks.push({ label: s.type, description: s.enabled ? "Ativo" : "Oculto", visible: s.enabled });
        }
      }
    }
  }

  const editorHref = `/empresa/${params.companyId}/landing/editor`;
  const viewsCount = page?.viewsCount ?? 0;
  const publishedJobs = publicData?.jobs.length ?? 0;

  return (
    <CompanyLayout title="Landing page">
      <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-gutter-lg">
        {loading ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Carregando landing page...</p>
        ) : notFound || !page ? (
          <section className="flex flex-col items-center gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl text-center">
            <Globe className="h-10 w-10 text-bridge-700" aria-hidden="true" />
            <h2 className="font-headline text-headline-md text-navy-900">Sua landing page ainda não foi criada</h2>
            <p className="max-w-lg font-body text-body-md text-light-on-surface-variant">
              Crie a página de carreiras da sua empresa com textos, benefícios, blocos de talentos e SEO. Você pode
              salvar como rascunho e publicar quando estiver pronto.
            </p>
            <Link href={editorHref} className={buttonVariants()}>
              <Pencil className="h-4 w-4" /> Criar landing page
            </Link>
          </section>
        ) : (
          <>
            {/* Status + URL + ações */}
            <section className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="font-headline text-headline-md text-navy-900">
                      {company?.tradeName ?? "Página de carreiras"}
                    </h2>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                        isPublished
                          ? "bg-success-bg text-light-on-surface"
                          : "bg-light-surface-container text-light-on-surface-variant"
                      }`}
                    >
                      {isPublished ? "Publicada" : "Rascunho"}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {page.headline || "Sem título principal definido"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={editorHref} className={buttonVariants({ variant: "outline" })}>
                    <Pencil className="h-4 w-4" /> Editar landing page
                  </Link>
                  {isPublished ? (
                    <Button type="button" variant="outline" onClick={handleUnpublish} disabled={acting}>
                      <Undo2 className="h-4 w-4" /> {acting ? "Processando..." : "Despublicar"}
                    </Button>
                  ) : (
                    <Button type="button" onClick={handlePublish} disabled={acting}>
                      <Send className="h-4 w-4" /> {acting ? "Publicando..." : "Publicar"}
                    </Button>
                  )}
                </div>
              </div>

              {publicUrl && (
                <div className="flex flex-wrap items-center gap-2 rounded border border-light-outline-variant bg-light-surface-container-low p-3">
                  <span className="font-label text-label-sm text-light-on-surface-variant">Link público</span>
                  <span className="min-w-0 flex-1 truncate font-mono text-mono-md text-bridge-700">
                    {publicUrl}
                  </span>
                  <button
                    type="button"
                    onClick={copyLink}
                    className="inline-flex items-center gap-1 rounded border border-light-outline bg-light-surface px-2.5 py-1 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copiar
                  </button>
                  <a
                    href={`/empresas/${slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-light-outline bg-light-surface px-2.5 py-1 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Abrir
                  </a>
                </div>
              )}

              {!isPublished && (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  A página está em rascunho — publifique para que o link público e o domínio próprio passem a responder.
                </p>
              )}
            </section>

            {/* Estatísticas */}
            <section className="grid grid-cols-1 gap-gutter-md sm:grid-cols-3">
              <article className="flex flex-col gap-1.5 rounded-md border border-light-outline-variant bg-light-surface p-5">
                <span className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant">
                  <Eye className="h-4 w-4" aria-hidden="true" /> Visitas
                </span>
                <p className="font-headline text-headline-lg tabular-nums text-navy-900">
                  {viewsCount.toLocaleString("pt-BR")}
                </p>
                <span className="font-body text-body-sm text-light-on-surface-variant">visualizações acumuladas</span>
              </article>
              <article className="flex flex-col gap-1.5 rounded-md border border-light-outline-variant bg-light-surface p-5">
                <span className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant">
                  <BarChart3 className="h-4 w-4" aria-hidden="true" /> Vagas publicadas
                </span>
                <p className="font-headline text-headline-lg tabular-nums text-navy-900">
                  {publishedJobs.toLocaleString("pt-BR")}
                </p>
                <Link href={`/empresa/${params.companyId}/vagas`} className="font-body text-body-sm text-bridge-700 hover:underline">
                  Ver vagas
                </Link>
              </article>
              <article className="flex flex-col gap-1.5 rounded-md border border-light-outline-variant bg-light-surface p-5">
                <span className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant">
                  <Globe className="h-4 w-4" aria-hidden="true" /> Domínio
                </span>
                <p className="truncate font-title text-title-md text-navy-900">
                  {page.customDomain || "Não configurado"}
                </p>
                <Link href={`/empresa/${params.companyId}/dominio`} className="font-body text-body-sm text-bridge-700 hover:underline">
                  Configurar domínio próprio
                </Link>
              </article>
            </section>

            {/* Blocos */}
            <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
              <header className="flex items-center justify-between border-b border-light-outline-variant px-gutter-lg py-4">
                <div>
                  <h3 className="font-headline text-headline-sm text-navy-900">Blocos da página</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Resumo do conteúdo configurado no editor.
                  </p>
                </div>
                <Link href={editorHref} className="font-label text-label-md text-bridge-700 hover:underline">
                  Editar conteúdo
                </Link>
              </header>
              <ul className="divide-y divide-light-outline-variant">
                {blocks.map((b) => (
                  <li key={b.label} className="flex items-center justify-between gap-4 px-gutter-lg py-3">
                    <div>
                      <p className="font-label text-label-md text-navy-900">{b.label}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">{b.description}</p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-label text-label-sm ${
                        b.visible
                          ? "bg-success-bg text-light-on-surface"
                          : "bg-light-surface-container text-light-on-surface-variant"
                      }`}
                    >
                      {b.visible && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      {b.visible ? "Visível" : "Oculto"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <div className="flex flex-wrap items-center gap-3">
              <Link href={`/empresa/${params.companyId}/dominio`} className={buttonVariants({ variant: "outline" })}>
                <Globe className="h-4 w-4" /> Domínio próprio
              </Link>
              <Link href={`/empresa/${params.companyId}/perfil`} className={buttonVariants({ variant: "outline" })}>
                Perfil da empresa
              </Link>
            </div>
          </>
        )}
      </div>
    </CompanyLayout>
  );
}
