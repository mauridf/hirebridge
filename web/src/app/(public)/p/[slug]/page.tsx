import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Award,
  ExternalLink,
  GraduationCap,
  Languages,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  formatProficiency,
  formatSkillLevel,
  getPublicCandidateProfile,
  type PublicCandidateEducation,
  type PublicCandidateExperience,
  type PublicCandidateProfile,
} from "@/lib/public-api";
import { CopyProfileLink } from "./copy-link-button";

interface PublicProfilePageProps {
  params: Promise<{ slug: string }>;
}

const MONTHS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "HB";
  const first = parts[0]?.charAt(0) ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.charAt(0) ?? "" : "";
  return (first + last).toUpperCase() || "HB";
}

function formatMonthYear(value?: string | null): string {
  if (!value) return "";
  const raw = value.trim();
  if (/^\d{4}$/.test(raw)) return raw;
  const iso = /^(\d{4})-(\d{2})/.exec(raw);
  if (iso) {
    const month = Number(iso[2]);
    if (month >= 1 && month <= 12) return `${MONTHS[month - 1]} ${iso[1]}`;
  }
  const date = new Date(raw);
  if (!Number.isNaN(date.getTime())) {
    return `${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
  }
  return raw;
}

function yearOf(value?: string | null): string {
  if (!value) return "";
  const match = /^(\d{4})/.exec(value.trim());
  return match ? match[1] : formatMonthYear(value);
}

function formatExperiencePeriod(exp: PublicCandidateExperience): string {
  const start = formatMonthYear(exp.startDate);
  const end = formatMonthYear(exp.endDate);
  if (exp.isCurrent) return start ? `${start} – atual` : "Atual";
  if (start && end) return `${start} – ${end}`;
  return start || end;
}

function educationStatusLabel(status?: string | null): string {
  const raw = (status ?? "").trim();
  if (!raw) return "";
  const key = raw.toLowerCase().replace(/[\s_-]/g, "");
  if (["completed", "concluido", "concluida", "graduated", "formado"].includes(key)) {
    return "Concluído";
  }
  if (["inprogress", "cursando", "ongoing", "enrolled", "matriculado"].includes(key)) {
    return "Cursando";
  }
  if (["incomplete", "incompleto", "trancado", "incompleta"].includes(key)) {
    return "Incompleto";
  }
  return raw;
}

function formatEducationYears(edu: PublicCandidateEducation): string {
  const start = edu.startYear != null && String(edu.startYear).trim() !== "" ? String(edu.startYear).trim() : "";
  const end = edu.endYear != null && String(edu.endYear).trim() !== "" ? String(edu.endYear).trim() : "";
  if (start && end) return `${start} – ${end}`;
  if (start) return start;
  return end;
}

function safeLinkedInUrl(value?: string | null): string | null {
  const raw = (value ?? "").trim();
  if (!raw) return null;
  return /^https?:\/\//i.test(raw) ? raw : null;
}

function resolveHeadline(profile: PublicCandidateProfile): string {
  return (profile.headline ?? profile.profile?.headline ?? "").trim();
}

function resolveDescription(profile: PublicCandidateProfile): string {
  const about = (profile.about ?? "").trim();
  if (about) return about;
  const summary = (profile.profile?.summary ?? "").trim();
  if (summary) return summary;
  const headline = resolveHeadline(profile);
  if (headline) return `${profile.fullName} — ${headline}`;
  return `Perfil profissional público de ${profile.fullName} no HireBridge.`;
}

export async function generateMetadata({ params }: PublicProfilePageProps): Promise<Metadata> {
  const { slug } = await params;
  let profile: PublicCandidateProfile | null = null;
  try {
    profile = await getPublicCandidateProfile(slug);
  } catch {
    profile = null;
  }

  if (!profile) {
    return {
      title: "Perfil não encontrado",
      description: "Perfil profissional público não encontrado no HireBridge.",
    };
  }

  const headline = resolveHeadline(profile);
  const title = headline ? `${profile.fullName} — ${headline}` : profile.fullName;
  const description = resolveDescription(profile);

  return {
    title,
    description,
    openGraph: {
      title: `${title} · HireBridge`,
      description,
      type: "profile",
    },
  };
}

export default async function PublicCandidateProfilePage({ params }: PublicProfilePageProps) {
  const { slug } = await params;
  const profile = await getPublicCandidateProfile(slug);

  if (!profile) notFound();

  const data = profile.profile ?? null;
  const headline = resolveHeadline(profile);
  const about = (profile.about ?? "").trim();
  const summary = (data?.summary ?? "").trim();
  const hasDistinctSummary = summary.length > 0 && summary !== about;
  const city = (data?.city ?? "").trim();
  const state = (data?.state ?? "").trim();
  const locationLabel = [city, state].filter(Boolean).join(", ");
  const linkedinUrl = safeLinkedInUrl(data?.linkedinUrl);

  const skills = (data?.skills ?? []).filter(
    (skill) => skill && typeof skill.name === "string" && skill.name.trim().length > 0
  );
  const experiences = (data?.experiences ?? []).filter(
    (exp) => exp && typeof exp.title === "string" && exp.title.trim().length > 0
  );
  const educations = (data?.educations ?? []).filter(
    (edu) =>
      edu &&
      [edu.institution, edu.degree, edu.course].some(
        (value) => typeof value === "string" && value.trim().length > 0
      )
  );
  const languages = (data?.languages ?? []).filter(
    (lang) => lang && typeof lang.language === "string" && lang.language.trim().length > 0
  );
  const certifications = (data?.certifications ?? []).filter(
    (cert) => cert && typeof cert.name === "string" && cert.name.trim().length > 0
  );

  const contactEmail = profile.showContact ? (profile.contact?.email ?? "").trim() : "";
  const contactPhone = profile.showContact ? (profile.contact?.phone ?? "").trim() : "";
  const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail);
  const phoneHref = contactPhone ? `tel:${contactPhone.replace(/[^\d+]/g, "")}` : "";
  const showContactCard = profile.showContact && (emailIsValid || contactPhone.length > 0);

  const displaySlug = (profile.slug || slug).trim();
  const viewsCount =
    typeof profile.viewsCount === "number" && profile.viewsCount > 0
      ? profile.viewsCount
      : null;

  const hasAboutSection = about.length > 0 || hasDistinctSummary;
  const hasLeftContent =
    hasAboutSection || experiences.length > 0 || educations.length > 0;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.fullName,
    jobTitle: headline || undefined,
    description: resolveDescription(profile),
    url: `${appUrl.replace(/\/$/, "")}/p/${encodeURIComponent(displaySlug)}`,
    address: locationLabel
      ? {
          "@type": "PostalAddress",
          addressLocality: city || undefined,
          addressRegion: state || undefined,
          addressCountry: "BR",
        }
      : undefined,
    knowsAbout: skills.map((skill) => skill.name),
  };

  return (
    <PublicLayout>
      <div className="bg-light-surface-container-low py-gutter-xl">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-gutter-lg px-gutter-lg">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
          />

          {/* Cabeçalho do perfil */}
          <section
            aria-labelledby="perfil-nome"
            className="flex flex-wrap items-start justify-between gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl"
          >
            <div className="flex items-start gap-5">
              <div
                aria-hidden="true"
                className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-light-primary-container font-headline text-headline-md text-light-on-primary-container"
              >
                {initialsFromName(profile.fullName)}
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-bg px-2.5 py-0.5 font-label text-label-sm text-light-on-surface">
                    <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                    Perfil verificado · opt-in
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface-variant">
                    /p/{displaySlug}
                  </span>
                </div>
                <h1
                  id="perfil-nome"
                  className="text-balance font-headline text-headline-lg text-navy-900"
                >
                  {profile.fullName}
                </h1>
                {headline && (
                  <p className="font-title text-title-md text-light-on-surface">{headline}</p>
                )}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-body-md text-light-on-surface-variant">
                  {locationLabel && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                      {locationLabel}
                    </span>
                  )}
                  {viewsCount !== null && (
                    <span className="tabular-nums">
                      {viewsCount.toLocaleString("pt-BR")}{" "}
                      {viewsCount === 1 ? "visualização" : "visualizações"}
                    </span>
                  )}
                  {linkedinUrl && (
                    <a
                      href={linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded font-label text-label-md text-bridge-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                    >
                      LinkedIn
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-start gap-gutter-sm">
              <CopyProfileLink />
              <Link
                href="/vagas"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-10 gap-2 px-5 text-label-lg"
                )}
              >
                Ver vagas abertas
              </Link>
            </div>
          </section>

          {/* Conteúdo em 2 colunas */}
          <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
            <div className="flex flex-col gap-gutter-lg lg:col-span-8">
              {about.length > 0 && (
                <section
                  aria-labelledby="perfil-sobre"
                  className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
                >
                  <h2
                    id="perfil-sobre"
                    className="font-headline text-headline-sm text-navy-900"
                  >
                    Sobre
                  </h2>
                  <p className="max-w-prose whitespace-pre-line text-pretty font-body text-body-md text-light-on-surface">
                    {about}
                  </p>
                </section>
              )}

              {hasDistinctSummary && (
                <section
                  aria-labelledby="perfil-resumo"
                  className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
                >
                  <h2
                    id="perfil-resumo"
                    className="font-headline text-headline-sm text-navy-900"
                  >
                    Resumo profissional
                  </h2>
                  <p className="max-w-prose whitespace-pre-line text-pretty font-body text-body-md text-light-on-surface">
                    {summary}
                  </p>
                </section>
              )}

              {experiences.length > 0 && (
                <section
                  aria-labelledby="perfil-experiencia"
                  className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
                >
                  <h2
                    id="perfil-experiencia"
                    className="font-headline text-headline-sm text-navy-900"
                  >
                    Experiência profissional
                  </h2>
                  <ol className="relative ml-1 flex flex-col gap-5 border-l border-light-outline-variant pl-5">
                    {experiences.map((exp, index) => {
                      const period = formatExperiencePeriod(exp);
                      const company = (exp.companyName ?? "").trim();
                      const description = (exp.description ?? "").trim();
                      return (
                        <li
                          key={`${exp.title}-${company}-${index}`}
                          className="relative flex flex-col gap-1.5"
                        >
                          <span
                            aria-hidden="true"
                            className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-light-surface bg-bridge-500"
                          />
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="font-label text-label-lg text-navy-900">
                              {exp.title}
                              {company && (
                                <span className="font-normal text-light-on-surface-variant">
                                  {" "}
                                  · {company}
                                </span>
                              )}
                            </h3>
                            {period && (
                              <span className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                                {period}
                              </span>
                            )}
                          </div>
                          {description && (
                            <p className="max-w-prose whitespace-pre-line text-pretty font-body text-body-md text-light-on-surface-variant">
                              {description}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </section>
              )}

              {educations.length > 0 && (
                <section
                  aria-labelledby="perfil-formacao"
                  className="flex flex-col gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
                >
                  <h2
                    id="perfil-formacao"
                    className="font-headline text-headline-sm text-navy-900"
                  >
                    Formação acadêmica
                  </h2>
                  <ul className="flex flex-col gap-4">
                    {educations.map((edu, index) => {
                      const title = (edu.course ?? "").trim() || (edu.degree ?? "").trim() || "Formação";
                      const degreeExtra =
                        edu.degree && edu.course && edu.degree.trim() !== edu.course.trim()
                          ? edu.degree.trim()
                          : "";
                      const institution = (edu.institution ?? "").trim();
                      const years = formatEducationYears(edu);
                      const status = educationStatusLabel(edu.status);
                      return (
                        <li
                          key={`${title}-${institution}-${index}`}
                          className="flex flex-wrap items-start justify-between gap-2"
                        >
                          <div className="flex items-start gap-2.5">
                            <GraduationCap
                              className="mt-0.5 h-4 w-4 shrink-0 text-bridge-700"
                              aria-hidden="true"
                            />
                            <div className="flex flex-col gap-0.5">
                              <h3 className="font-label text-label-lg text-navy-900">{title}</h3>
                              {degreeExtra && (
                                <span className="font-body text-body-sm text-light-on-surface-variant">
                                  {degreeExtra}
                                </span>
                              )}
                              {institution && (
                                <span className="font-body text-body-md text-light-on-surface-variant">
                                  {institution}
                                </span>
                              )}
                            </div>
                          </div>
                          {(years || status) && (
                            <div className="flex flex-col items-start gap-0.5 sm:items-end">
                              {years && (
                                <span className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                                  {years}
                                </span>
                              )}
                              {status && (
                                <span className="font-label text-label-sm text-bridge-700">
                                  {status}
                                </span>
                              )}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {!hasLeftContent && (
                <section
                  aria-labelledby="perfil-sobre"
                  className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
                >
                  <h2
                    id="perfil-sobre"
                    className="font-headline text-headline-sm text-navy-900"
                  >
                    Sobre
                  </h2>
                  <p className="max-w-prose font-body text-body-md text-light-on-surface-variant">
                    Este perfil ainda não possui informações detalhadas. Explore as vagas
                    abertas para encontrar oportunidades compatíveis com o seu perfil.
                  </p>
                  <Link
                    href="/vagas"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                      "h-10 w-fit px-4"
                    )}
                  >
                    Explorar vagas
                  </Link>
                </section>
              )}
            </div>

            {/* Coluna lateral */}
            <aside
              aria-label="Informações complementares do perfil"
              className="flex flex-col gap-gutter-lg lg:col-span-4"
            >
              {skills.length > 0 && (
                <section
                  aria-labelledby="perfil-skills"
                  className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
                >
                  <h2
                    id="perfil-skills"
                    className="font-headline text-headline-sm text-navy-900"
                  >
                    Competências
                  </h2>
                  <ul className="flex flex-wrap gap-2">
                    {skills.map((skill, index) => (
                      <li
                        key={`${skill.name}-${index}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container px-2.5 py-1 font-label text-label-sm text-navy-900"
                      >
                        {skill.name}
                        {skill.level && (
                          <span className="font-body font-normal text-light-on-surface-variant">
                            · {formatSkillLevel(skill.level)}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {languages.length > 0 && (
                <section
                  aria-labelledby="perfil-idiomas"
                  className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
                >
                  <div className="flex items-center gap-2">
                    <Languages className="h-5 w-5 text-bridge-700" aria-hidden="true" />
                    <h2
                      id="perfil-idiomas"
                      className="font-headline text-headline-sm text-navy-900"
                    >
                      Idiomas
                    </h2>
                  </div>
                  <ul className="flex flex-col gap-2">
                    {languages.map((lang, index) => (
                      <li
                        key={`${lang.language}-${index}`}
                        className="flex flex-wrap items-baseline justify-between gap-2 font-body text-body-md"
                      >
                        <span className="text-navy-900">{lang.language}</span>
                        <span className="text-light-on-surface-variant">
                          {formatProficiency(lang.proficiency) || lang.proficiency}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {certifications.length > 0 && (
                <section
                  aria-labelledby="perfil-certificacoes"
                  className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
                >
                  <h2
                    id="perfil-certificacoes"
                    className="font-headline text-headline-sm text-navy-900"
                  >
                    Certificações
                  </h2>
                  <ul className="flex flex-col gap-3">
                    {certifications.map((cert, index) => {
                      const issuer = (cert.issuer ?? "").trim();
                      const issuedYear = yearOf(cert.issueDate);
                      const meta = [issuer, issuedYear].filter(Boolean).join(" · ");
                      return (
                        <li key={`${cert.name}-${index}`} className="flex items-start gap-2.5">
                          <Award
                            className="mt-0.5 h-4 w-4 shrink-0 text-bridge-700"
                            aria-hidden="true"
                          />
                          <div className="flex flex-col gap-0.5">
                            <span className="font-label text-label-md text-navy-900">
                              {cert.name}
                            </span>
                            {meta && (
                              <span className="font-body text-body-sm text-light-on-surface-variant">
                                {meta}
                              </span>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {showContactCard && (
                <section
                  aria-labelledby="perfil-contato"
                  className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
                >
                  <h2
                    id="perfil-contato"
                    className="font-headline text-headline-sm text-navy-900"
                  >
                    Contato
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    O candidato autorizou a exibição destes dados de contato.
                  </p>
                  <ul className="flex flex-col gap-2 font-body text-body-md">
                    {emailIsValid && (
                      <li>
                        <a
                          href={`mailto:${contactEmail}`}
                          className="inline-flex items-start gap-2 break-all rounded text-bridge-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                        >
                          <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          {contactEmail}
                        </a>
                      </li>
                    )}
                    {contactPhone && (
                      <li>
                        <a
                          href={phoneHref}
                          className="inline-flex items-start gap-2 break-all rounded text-bridge-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                        >
                          <Phone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          {contactPhone}
                        </a>
                      </li>
                    )}
                  </ul>
                </section>
              )}

              <section
                aria-labelledby="perfil-privacidade"
                className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
              >
                <div className="flex items-center gap-2 text-bridge-700">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  <h2
                    id="perfil-privacidade"
                    className="font-label text-label-md text-navy-900"
                  >
                    Perfil verificado · opt-in
                  </h2>
                </div>
                <p className="text-pretty font-body text-body-sm text-light-on-surface-variant">
                  {showContactCard
                    ? "Perfil público autorizado pelo candidato no HireBridge (opt-in). Os dados de contato exibidos foram disponibilizados voluntariamente e podem ser removidos a qualquer momento."
                    : "Perfil público autorizado pelo candidato no HireBridge (opt-in). Os dados de contato permanecem protegidos e só são compartilhados quando o candidato autoriza."}
                </p>
                <Link
                  href="/legal/privacidade"
                  className="w-fit rounded font-label text-label-md text-bridge-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  Privacidade e LGPD
                </Link>
              </section>
            </aside>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
