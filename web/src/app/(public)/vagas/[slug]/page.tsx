import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bookmark } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  formatContractType,
  formatLocation,
  formatSalary,
  formatSeniority,
  formatSkillLevel,
  formatWorkModel,
  getPublicJob,
  type PublicJobDetail,
} from "@/lib/public-api";
import { ShareJobButton } from "./share-button";

interface JobDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function JobDetailPage({ params }: JobDetailPageProps) {
  const { slug } = await params;
  let job: PublicJobDetail;
  try {
    job = await getPublicJob(slug);
  } catch {
    notFound();
  }

  const applyHref = `/entrar?next=${encodeURIComponent(`/vagas/${job.slug}`)}`;
  const saveHref = `/entrar?next=${encodeURIComponent("/app/vagas-salvas")}`;
  const companyLocation = formatLocation(job.company.city, job.company.state);
  const metaParts = [
    job.company.name,
    formatWorkModel(job.workModel),
    formatLocation(job.city, job.state),
    formatContractType(job.contractType),
    formatSeniority(job.seniority),
  ].filter(Boolean);
  const hasSalaryRange =
    job.salaryVisible && Boolean(job.salaryMinCents || job.salaryMaxCents);
  const skills = job.skills ?? [];
  const benefits = job.benefits ?? [];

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
      address: {
        "@type": "PostalAddress",
        addressLocality: job.city,
        addressRegion: job.state,
        addressCountry: "BR",
      },
    },
    baseSalary:
      job.salaryVisible && job.salaryMinCents
        ? {
            "@type": "MonetaryAmount",
            currency: "BRL",
            value: {
              "@type": "QuantitativeValue",
              minValue: job.salaryMinCents / 100,
              maxValue: (job.salaryMaxCents ?? job.salaryMinCents) / 100,
              unitText: "MONTH",
            },
          }
        : undefined,
  };

  return (
    <PublicLayout>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="bg-light-surface-container-low py-gutter-xl">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-gutter-lg px-gutter-lg">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Link
              href="/vagas"
              className="inline-flex items-center gap-1.5 rounded font-label text-label-md text-light-on-surface-variant transition-colors hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Voltar para vagas
            </Link>
            <ShareJobButton title={job.title} />
          </div>

          <section className="flex flex-wrap items-start justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
            <div className="flex flex-col gap-1.5">
              {job.isPcd && (
                <span className="inline-flex w-fit items-center rounded-full bg-coral-100 px-3 py-1 font-label text-label-sm text-light-on-surface">
                  Vaga afirmativa · PcD
                </span>
              )}
              <h1 className="text-balance font-headline text-headline-lg text-navy-900">
                {job.title}
              </h1>
              <p className="font-body text-body-lg text-light-on-surface-variant">
                {metaParts.join(" · ")}
              </p>
              <p className="mt-1 font-headline text-headline-sm tabular-nums text-bridge-700">
                {formatSalary(job.salaryMinCents, job.salaryMaxCents, job.salaryVisible)}
                {hasSalaryRange ? " / mês" : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <Link
                href={saveHref}
                className="inline-flex items-center gap-1.5 rounded border border-light-outline bg-light-surface px-4 py-2.5 font-label text-label-lg text-light-on-surface transition-colors hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
              >
                <Bookmark className="h-4 w-4" aria-hidden="true" /> Salvar
              </Link>
              <Link
                href={applyHref}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-11 gap-2 px-6 text-label-lg"
                )}
              >
                Candidatar-se
              </Link>
            </div>
          </section>

          <section
            aria-label="Detalhes da vaga"
            className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl"
          >
            <div>
              <h2 className="mb-2 font-headline text-headline-sm text-navy-900">Sobre a vaga</h2>
              <p className="max-w-prose whitespace-pre-line font-body text-body-lg text-light-on-surface-variant">
                {job.description}
              </p>
            </div>
            {job.responsibilities && (
              <div>
                <h2 className="mb-2 font-headline text-headline-sm text-navy-900">
                  Responsabilidades
                </h2>
                <p className="max-w-prose whitespace-pre-line font-body text-body-md text-light-on-surface-variant">
                  {job.responsibilities}
                </p>
              </div>
            )}
            {job.requirements && (
              <div>
                <h2 className="mb-2 font-headline text-headline-sm text-navy-900">Requisitos</h2>
                <p className="max-w-prose whitespace-pre-line font-body text-body-md text-light-on-surface-variant">
                  {job.requirements}
                </p>
              </div>
            )}
            {job.niceToHave && (
              <div>
                <h2 className="mb-2 font-headline text-headline-sm text-navy-900">Diferenciais</h2>
                <p className="max-w-prose whitespace-pre-line font-body text-body-md text-light-on-surface-variant">
                  {job.niceToHave}
                </p>
              </div>
            )}
            {skills.length > 0 && (
              <div>
                <h2 className="mb-2 font-headline text-headline-sm text-navy-900">
                  Competências
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {skills.map((skill) => (
                    <li
                      key={skill.skillId}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-label text-label-md",
                        skill.isRequired
                          ? "bg-light-primary-container text-light-on-primary-container"
                          : "bg-light-surface-container text-light-on-surface"
                      )}
                    >
                      {skill.name}
                      {skill.level && (
                        <span className="font-body text-body-sm font-normal opacity-80">
                          · {formatSkillLevel(skill.level)}
                        </span>
                      )}
                      {skill.isRequired && (
                        <span className="font-body text-body-sm font-normal opacity-80">
                          · obrigatória
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {benefits.length > 0 && (
              <div>
                <h2 className="mb-2 font-headline text-headline-sm text-navy-900">Benefícios</h2>
                <div className="flex flex-wrap gap-2">
                  {benefits.map((benefit) => (
                    <span
                      key={benefit.name}
                      title={benefit.description ?? undefined}
                      className="rounded-full bg-light-surface-container px-3 py-1.5 font-label text-label-md text-light-on-surface"
                    >
                      {benefit.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="flex flex-wrap items-start justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
            <div className="flex items-start gap-4">
              {job.company.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={job.company.logoUrl}
                  alt={`Logo de ${job.company.name}`}
                  className="h-12 w-12 shrink-0 rounded border border-light-outline-variant bg-light-surface object-contain p-1"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-light-primary-container font-headline text-title-md text-light-on-primary-container"
                >
                  {job.company.name.trim().charAt(0).toUpperCase() || "E"}
                </span>
              )}
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-sm text-navy-900">
                  Sobre a {job.company.name}
                </h2>
                {job.company.about && (
                  <p className="max-w-prose font-body text-body-md text-light-on-surface-variant">
                    {job.company.about}
                  </p>
                )}
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {companyLocation}
                </p>
              </div>
            </div>
            <Link
              href={`/empresas/${job.company.slug}`}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-10 shrink-0 px-4"
              )}
            >
              Ver página da empresa
            </Link>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
