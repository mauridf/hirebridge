import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ExternalLink, Globe, MapPin } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  formatContractType,
  formatLocation,
  formatSalary,
  formatWorkModel,
  getPublicCompanyPage,
  resolveCompanyBenefits,
  type PublicCompanyPage,
} from "@/lib/public-api";

const DEFAULT_BENEFITS = [
  "VR / VA flexível",
  "Plano de saúde",
  "Home office",
  "Auxílio bem-estar",
];

function safeWebsiteUrl(value?: string | null): string | null {
  const raw = (value ?? "").trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^[\w-]+(\.[\w-]+)+/.test(raw)) return `https://${raw}`;
  return null;
}

export default async function CompanyLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let page: PublicCompanyPage;
  try {
    page = await getPublicCompanyPage(slug);
  } catch {
    notFound();
  }

  const { company, page: p, jobs } = page;

  const benefitsFromApi = resolveCompanyBenefits({
    benefits: page.benefits ?? p.benefits ?? null,
    benefitsJson: p.benefitsJson,
  });
  const benefits = benefitsFromApi.length > 0 ? benefitsFromApi : DEFAULT_BENEFITS;

  const locationLabel = [company.city, company.state]
    .map((part) => (part ?? "").trim())
    .filter(Boolean)
    .join(", ");
  const hasCoordinates =
    typeof company.latitude === "number" && typeof company.longitude === "number";
  const mapsQuery = hasCoordinates
    ? `${company.latitude},${company.longitude}`
    : locationLabel;
  const mapsUrl = mapsQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`
    : null;

  const websiteUrl = safeWebsiteUrl(company.website);
  const metaBadge = [
    locationLabel || null,
    company.size ? company.size : null,
    company.segment ? company.segment : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: company.name,
    url: `${process.env.NEXT_PUBLIC_APP_URL}/empresas/${company.slug}`,
    logo: company.logoUrl ?? undefined,
    description: company.about ?? undefined,
    address: locationLabel
      ? {
          "@type": "PostalAddress",
          addressLocality: company.city ?? undefined,
          addressRegion: company.state ?? undefined,
          addressCountry: "BR",
        }
      : undefined,
    sameAs: websiteUrl ?? undefined,
  };

  return (
    <PublicLayout>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      {/* Hero */}
      <section className="border-b border-light-outline-variant bg-light-surface-container-low py-section">
        <div className="mx-auto flex max-w-300 flex-col gap-gutter-md px-gutter-lg">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm text-light-on-primary-container">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {metaBadge || "Empresa no HireBridge"}
            </span>
            {websiteUrl && (
              <a
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded font-label text-label-md text-bridge-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
              >
                <Globe className="h-4 w-4" aria-hidden="true" />
                Site da empresa
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="flex items-start gap-4">
            {company.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={company.logoUrl}
                alt={`Logo de ${company.name}`}
                className="hidden h-16 w-16 shrink-0 rounded-md border border-light-outline-variant bg-light-surface object-contain p-2 sm:block"
              />
            )}
            <h1 className="max-w-3xl text-balance font-display text-display-lg text-navy-900">
              {p.headline ?? `Trabalhe na ${company.name}`}
            </h1>
          </div>

          <p className="max-w-2xl font-body text-body-lg text-light-on-surface-variant">
            {p.subheadline ?? company.about}
          </p>
          <div className="flex flex-wrap items-center gap-gutter-md pt-2">
            <Link
              href="#vagas-abertas"
              className={cn(buttonVariants({ size: "lg" }), "h-11 px-6 text-label-lg")}
            >
              Ver vagas abertas ({jobs.length})
            </Link>
            <Link
              href="#sobre"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-11 px-6 text-label-lg"
              )}
            >
              Conhecer a empresa
            </Link>
          </div>
        </div>
      </section>

      {/* Sobre e Benefícios */}
      <section id="sobre" className="scroll-mt-24 border-b border-light-outline-variant bg-light-surface py-section">
        <div className="mx-auto grid max-w-300 grid-cols-1 gap-gutter-xl px-gutter-lg lg:grid-cols-12">
          <div className="flex flex-col gap-3 lg:col-span-6">
            <h2 className="font-headline text-headline-md text-navy-900">
              Sobre a {company.name}
            </h2>
            <p className="max-w-prose text-balance whitespace-pre-line font-body text-body-lg text-light-on-surface-variant">
              {p.about ?? company.about ?? "Empresa em destaque no HireBridge."}
            </p>
            {p.culture && (
              <p className="max-w-prose whitespace-pre-line font-body text-body-md text-light-on-surface-variant">
                {p.culture}
              </p>
            )}
          </div>
          <div id="beneficios" className="flex scroll-mt-24 flex-col gap-3 lg:col-span-6">
            <h2 className="font-headline text-headline-md text-navy-900">Benefícios</h2>
            <ul className="grid grid-cols-1 gap-gutter-sm sm:grid-cols-2">
              {benefits.map((benefit, index) => (
                <li
                  key={`${benefit}-${index}`}
                  className="flex items-center gap-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-low p-3.5"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-bridge-700"
                    aria-hidden="true"
                  />
                  <span className="font-label text-label-md text-light-on-surface">
                    {benefit}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Vagas abertas */}
      <section
        id="vagas-abertas"
        className="scroll-mt-24 border-b border-light-outline-variant bg-light-surface-container-low py-section"
      >
        <div className="mx-auto flex max-w-300 flex-col gap-gutter-lg px-gutter-lg">
          <h2 className="font-headline text-headline-lg tabular-nums text-navy-900">
            Vagas abertas ({jobs.length})
          </h2>
          {jobs.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant">
              Nenhuma vaga aberta no momento. Entre no banco de talentos para ser avisado.
            </p>
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-gutter-lg md:grid-cols-2">
              {jobs.map((job) => (
                <article
                  key={job.id}
                  className="flex flex-col justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-6 shadow-sm transition-colors hover:border-bridge-500"
                >
                  <header className="flex flex-col gap-1">
                    <h3 className="font-title text-title-lg text-light-on-surface">
                      {job.title}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {formatWorkModel(job.workModel)} ·{" "}
                      {formatLocation(job.city, job.state)}
                    </p>
                  </header>
                  <p className="font-body text-body-md tabular-nums text-light-on-surface">
                    {formatSalary(job.salaryMinCents, job.salaryMaxCents, job.salaryVisible)}{" "}
                    · {formatContractType(job.contractType)}
                  </p>
                  <footer className="flex justify-end border-t border-light-outline-variant pt-3">
                    <Link
                      href={`/vagas/${job.slug}`}
                      className={cn(buttonVariants({ size: "sm" }), "h-9 px-4 text-label-md")}
                    >
                      Ver vaga
                    </Link>
                  </footer>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Localização e Banco de talentos */}
      <section id="localizacao" className="scroll-mt-24 bg-light-surface py-section">
        <div className="mx-auto grid max-w-300 grid-cols-1 items-center gap-gutter-xl px-gutter-lg lg:grid-cols-12">
          <div className="flex flex-col gap-3 lg:col-span-6">
            <h2 className="font-headline text-headline-md text-navy-900">Onde estamos</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {locationLabel || "Localização não informada."}
            </p>
            <div className="flex min-h-56 flex-col items-center justify-center gap-2 rounded-md border border-light-outline-variant bg-light-surface-container px-gutter-md py-gutter-lg text-center">
              <MapPin className="h-8 w-8 text-bridge-700" aria-hidden="true" />
              <span className="font-label text-label-md text-light-on-surface">
                Mapa · {locationLabel || "Localização não informada"}
              </span>
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded font-label text-label-md text-bridge-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  Abrir no mapa
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {hasCoordinates && (
                <span className="font-mono text-body-sm text-light-on-surface-variant">
                  {company.latitude!.toFixed(4)}, {company.longitude!.toFixed(4)}
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-4 rounded-md bg-navy-900 p-gutter-xl text-dark-on-surface lg:col-span-6">
            <h2 className="font-headline text-headline-md text-dark-on-surface">
              Não encontrou a vaga ideal?
            </h2>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Entre no banco de talentos da {company.name} e receba um aviso quando surgir uma
              oportunidade com o seu perfil.
            </p>
            <div>
              <Link
                href="/cadastro/candidato"
                className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-label-lg")}
              >
                Quero ser avisado
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Powered by HireBridge */}
      <div className="border-t border-light-outline-variant bg-light-surface-container py-6">
        <div className="mx-auto flex max-w-300 flex-wrap items-center justify-between gap-4 px-gutter-lg">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Esta página é powered by <strong className="text-navy-900">HireBridge</strong>
          </span>
          <div className="flex items-center gap-4 font-body text-body-sm text-light-on-surface-variant">
            <Link
              href="/legal/privacidade"
              className="rounded hover:text-light-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
            >
              Privacidade
            </Link>
            <Link
              href="/legal/termos"
              className="rounded hover:text-light-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
            >
              Termos
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
