import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Share2, Bookmark } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { buttonVariants } from "@/components/ui/button";
import { getPublicJob, formatSalary } from "@/lib/public-api";

export default async function JobDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let job;
  try {
    job = await getPublicJob(slug);
  } catch {
    notFound();
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description,
    datePosted: job.publishedAt,
    validThrough: job.expiresAt,
    employmentType: job.contractType.toUpperCase(),
    hiringOrganization: { "@type": "Organization", name: job.company.name },
    jobLocation: {
      "@type": "Place",
      address: { "@type": "PostalAddress", addressLocality: job.city, addressRegion: job.state, addressCountry: "BR" },
    },
    baseSalary: job.salaryVisible && job.salaryMinCents ? {
      "@type": "MonetaryAmount", currency: "BRL",
      value: { "@type": "QuantitativeValue", minValue: job.salaryMinCents / 100, maxValue: (job.salaryMaxCents ?? job.salaryMinCents) / 100, unitText: "MONTH" },
    } : undefined,
  };

  return (
    <PublicLayout>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-gutter-lg px-gutter-lg py-gutter-xl">
        <div className="flex items-center justify-between gap-2">
          <Link href="/vagas" className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface">
            <ArrowLeft className="h-4 w-4" /> Voltar para vagas
          </Link>
          <button type="button" className="inline-flex items-center gap-1.5 rounded border border-light-outline bg-light-surface px-3 py-1.5 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container">
            <Share2 className="h-4 w-4" /> Compartilhar
          </button>
        </div>

        <section className="flex flex-wrap items-start justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-headline text-headline-lg text-navy-900">{job.title}</h1>
            <p className="font-body text-body-lg text-light-on-surface-variant">
              {job.company.name} · {job.workModel} · {job.city ?? "Brasil"}{job.state ? `, ${job.state}` : ""} · {job.contractType} · {job.seniority}
            </p>
            <p className="mt-1 font-headline text-headline-sm tabular-nums text-bridge-700">
              {formatSalary(job.salaryMinCents, job.salaryMaxCents, job.salaryVisible)} / mês
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <button type="button" className="inline-flex items-center gap-1.5 rounded border border-light-outline bg-light-surface px-4 py-2.5 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container">
              <Bookmark className="h-4 w-4" /> Salvar
            </button>
            <Link href={`/entrar?next=/vagas/${job.slug}/candidatar`} className={buttonVariants({ size: "lg" })}>Candidatar-se</Link>
          </div>
        </section>

        <section className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
          <div>
            <h2 className="mb-2 font-headline text-headline-sm text-navy-900">Sobre a vaga</h2>
            <p className="max-w-prose whitespace-pre-line font-body text-body-lg text-light-on-surface-variant">{job.description}</p>
          </div>
          {job.responsibilities && (
            <div>
              <h2 className="mb-2 font-headline text-headline-sm text-navy-900">Responsabilidades</h2>
              <p className="max-w-prose whitespace-pre-line font-body text-body-md text-light-on-surface-variant">{job.responsibilities}</p>
            </div>
          )}
          {job.requirements && (
            <div>
              <h2 className="mb-2 font-headline text-headline-sm text-navy-900">Requisitos</h2>
              <p className="max-w-prose whitespace-pre-line font-body text-body-md text-light-on-surface-variant">{job.requirements}</p>
            </div>
          )}
          {job.niceToHave && (
            <div>
              <h2 className="mb-2 font-headline text-headline-sm text-navy-900">Diferenciais</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">{job.niceToHave}</p>
            </div>
          )}
          {job.benefits.length > 0 && (
            <div>
              <h2 className="mb-2 font-headline text-headline-sm text-navy-900">Benefícios</h2>
              <div className="flex flex-wrap gap-2">
                {job.benefits.map((b) => (
                  <span key={b.name} className="rounded-full bg-light-surface-container px-3 py-1.5 font-label text-label-md text-light-on-surface">{b.name}</span>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
          <div>
            <h2 className="mb-1 font-headline text-headline-sm text-navy-900">Sobre a {job.company.name}</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {job.company.city ?? ""}{job.company.state ? `, ${job.company.state}` : ""}
            </p>
          </div>
          <Link href={`/empresas/${job.company.slug}`} className={buttonVariants({ variant: "outline" })}>Ver página da empresa</Link>
        </section>
      </main>
    </PublicLayout>
  );
}