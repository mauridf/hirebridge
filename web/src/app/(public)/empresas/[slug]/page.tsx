import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, CheckCircle2 } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { buttonVariants } from "@/components/ui/button";
import { getPublicCompanyPage, formatSalary } from "@/lib/public-api";

export default async function CompanyLandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let page;
  try {
    page = await getPublicCompanyPage(slug);
  } catch {
    notFound();
  }

  const { company, page: p, jobs } = page;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: company.name,
    url: `${process.env.NEXT_PUBLIC_APP_URL}/empresas/${company.slug}`,
    logo: company.logoUrl,
    description: company.about,
  };

  return (
    <PublicLayout>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="border-b border-light-outline-variant bg-light-surface-container-low py-section">
        <div className="mx-auto flex max-w-300 flex-col gap-gutter-md px-gutter-lg">
          <span className="inline-flex items-center gap-2 self-start rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm text-light-on-primary-container">
            <MapPin className="h-4 w-4" />
            {company.city ?? "Brasil"}{company.state ? `, ${company.state}` : ""}{company.size ? ` · ${company.size}` : ""}{company.segment ? ` · ${company.segment}` : ""}
          </span>
          <h1 className="max-w-3xl text-balance font-display text-display-lg text-navy-900">
            {p.headline ?? `Trabalhe na ${company.name}`}
          </h1>
          <p className="max-w-2xl font-body text-body-lg text-light-on-surface-variant">
            {p.subheadline ?? company.about}
          </p>
          <div className="flex flex-wrap items-center gap-gutter-md pt-2">
            <Link href="#vagas-abertas" className={buttonVariants({ size: "lg" })}>Ver vagas abertas ({jobs.length})</Link>
            <Link href="#sobre" className={buttonVariants({ size: "lg", variant: "outline" })}>Conhecer a empresa</Link>
          </div>
        </div>
      </section>

      <section id="sobre" className="border-b border-light-outline-variant bg-light-surface py-section">
        <div className="mx-auto grid max-w-300 grid-cols-1 gap-gutter-xl px-gutter-lg lg:grid-cols-12">
          <div className="flex flex-col gap-3 lg:col-span-6">
            <h2 className="font-headline text-headline-md text-navy-900">Sobre a {company.name}</h2>
            <p className="max-w-prose text-balance font-body text-body-lg text-light-on-surface-variant">
              {p.about ?? company.about ?? "Empresa em destaque no HireBridge."}
            </p>
          </div>
          <div id="beneficios" className="flex flex-col gap-3 lg:col-span-6">
            <h2 className="font-headline text-headline-md text-navy-900">Benefícios</h2>
            <div className="grid grid-cols-2 gap-gutter-sm">
              {(["VR / VA flexível", "Plano de saúde", "Home office", "Auxílio bem-estar"]).map((b) => (
                <div key={b} className="flex items-center gap-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-low p-3.5">
                  <CheckCircle2 className="h-4 w-4 text-bridge-700" />
                  <span className="font-label text-label-md text-light-on-surface">{b}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="vagas-abertas" className="border-b border-light-outline-variant bg-light-surface-container-low py-section">
        <div className="mx-auto flex max-w-300 flex-col gap-gutter-lg px-gutter-lg">
          <h2 className="font-headline text-headline-lg tabular-nums text-navy-900">Vagas abertas ({jobs.length})</h2>
          {jobs.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant">Nenhuma vaga aberta no momento. Entre no banco de talentos para ser avisado.</p>
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-gutter-lg md:grid-cols-2">
              {jobs.map((job) => (
                <article key={job.id} className="flex flex-col justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-6 shadow-sm">
                  <header className="flex flex-col gap-1">
                    <h3 className="font-title text-title-lg text-light-on-surface">{job.title}</h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {job.workModel} · {job.city ?? "Brasil"}{job.state ? `, ${job.state}` : ""}
                    </p>
                  </header>
                  <p className="font-body text-body-md tabular-nums text-light-on-surface">
                    {formatSalary(job.salaryMinCents, job.salaryMaxCents, job.salaryVisible)} · {job.contractType}
                  </p>
                  <footer className="flex justify-end border-t border-light-outline-variant pt-3">
                    <Link href={`/vagas/${job.slug}`} className={buttonVariants({ size: "sm" })}>Ver vaga</Link>
                  </footer>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="localizacao" className="bg-light-surface py-section">
        <div className="mx-auto grid max-w-300 grid-cols-1 items-center gap-gutter-xl px-gutter-lg lg:grid-cols-12">
          <div className="flex flex-col gap-3 lg:col-span-6">
            <h2 className="font-headline text-headline-md text-navy-900">Onde estamos</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {company.city ?? "Brasil"}{company.state ? `, ${company.state}` : ""}
            </p>
            <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-md border border-light-outline-variant bg-light-surface-container">
              <MapPin className="h-8 w-8 text-bridge-700" />
              <span className="font-label text-label-md text-light-on-surface">Mapa · {company.city ?? "Brasil"}</span>
            </div>
          </div>
          <div className="flex flex-col gap-4 rounded-md bg-navy-900 p-gutter-xl text-dark-on-surface lg:col-span-6">
            <h2 className="font-headline text-headline-md text-dark-on-surface">Não encontrou a vaga ideal?</h2>
            <p className="font-body text-body-md text-dark-on-surface-variant">
              Entre no banco de talentos da {company.name} e receba um aviso quando surgir uma oportunidade com o seu perfil.
            </p>
            <Link href="/cadastro/candidato" className={buttonVariants({ size: "lg" })}>Quero ser avisado</Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}