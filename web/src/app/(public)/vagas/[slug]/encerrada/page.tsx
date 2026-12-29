import type { Metadata } from "next";
import Link from "next/link";
import { Archive, ArrowLeft, ArrowRight, BellPlus, SearchX } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  formatContractType,
  formatLocation,
  formatSalary,
  formatWorkModel,
  getSimilarJobs,
  type PublicJobSummary,
} from "@/lib/public-api";

export const metadata: Metadata = {
  title: "Vaga encerrada",
  description:
    "Esta vaga não está mais recebendo candidaturas. Veja vagas semelhantes abertas e explore outras oportunidades no HireBridge.",
};

interface ClosedJobPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ClosedJobPage({ params }: ClosedJobPageProps) {
  const { slug } = await params;

  let similarJobs: PublicJobSummary[] = [];
  try {
    similarJobs = await getSimilarJobs(slug);
  } catch {
    similarJobs = [];
  }

  return (
    <PublicLayout>
      <div className="bg-light-surface-container-low py-gutter-xl">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-gutter-lg px-gutter-lg">
          <Link
            href="/vagas"
            className="inline-flex w-fit items-center gap-1.5 rounded font-label text-label-md text-light-on-surface-variant transition-colors hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar para vagas
          </Link>

          <section
            aria-labelledby="vaga-encerrada-titulo"
            className="flex flex-col items-center gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl text-center"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-light-surface-container text-bridge-700"
            >
              <Archive className="h-7 w-7" />
            </span>
            <span className="inline-flex rounded-full bg-warning-bg px-3.5 py-1 font-mono text-mono-md uppercase tracking-wide text-navy-900">
              Vaga encerrada
            </span>
            <h1
              id="vaga-encerrada-titulo"
              className="max-w-2xl text-balance font-display text-display-md text-navy-900"
            >
              Esta vaga não está mais aberta
            </h1>
            <p className="max-w-xl text-balance font-body text-body-lg text-light-on-surface-variant">
              Ela pode ter sido encerrada, preenchida ou removida pelo recrutador. Não se
              preocupe: ainda temos outras oportunidades abertas esperando por você.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/vagas"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-11 gap-2 px-5 text-label-lg"
                )}
              >
                Ver todas as vagas
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/cadastro/candidato"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 gap-2 px-5 text-label-lg"
                )}
              >
                <BellPlus className="h-4 w-4" aria-hidden="true" />
                Criar perfil para ser avisado
              </Link>
            </div>
          </section>

          <section aria-labelledby="vagas-semelhantes-titulo" className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="vagas-semelhantes-titulo"
                  className="font-headline text-headline-md text-navy-900"
                >
                  Vagas semelhantes
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {similarJobs.length > 0
                    ? "Oportunidades abertas com perfil parecido com o da vaga encerrada."
                    : "Ainda não encontramos oportunidades parecidas com esta vaga."}
                </p>
              </div>
            </div>

            {similarJobs.length > 0 ? (
              <div className="grid grid-cols-1 items-stretch gap-gutter-md md:grid-cols-2">
                {similarJobs.map((job) => (
                  <article
                    key={job.id}
                    className="flex h-full flex-col justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-6 shadow-sm transition-colors hover:border-bridge-500"
                  >
                    <header className="flex flex-col gap-1">
                      <h3 className="font-title text-title-lg text-navy-900">
                        <Link
                          href={`/vagas/${job.slug}`}
                          className="rounded hover:text-bridge-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                        >
                          {job.title}
                        </Link>
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {job.companyName || "Empresa confidencial"} ·{" "}
                        {formatWorkModel(job.workModel) || "Modelo não informado"} ·{" "}
                        {formatLocation(job.city, job.state)}
                      </p>
                    </header>
                    <p className="font-body text-body-md tabular-nums text-light-on-surface">
                      {formatSalary(job.salaryMinCents, job.salaryMaxCents, job.salaryVisible)}
                      {job.contractType
                        ? ` · ${formatContractType(job.contractType)}`
                        : ""}
                    </p>
                    <footer className="flex justify-end border-t border-light-outline-variant pt-3">
                      <Link
                        href={`/vagas/${job.slug}`}
                        className={cn(buttonVariants({ size: "sm" }), "h-9 px-3 text-label-md")}
                      >
                        Ver vaga
                      </Link>
                    </footer>
                  </article>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-start gap-3 rounded-md border border-light-outline-variant bg-light-surface p-6">
                <SearchX className="h-6 w-6 text-bridge-700" aria-hidden="true" />
                <p className="max-w-prose font-body text-body-md text-light-on-surface-variant">
                  Não encontramos vagas semelhantes abertas no momento. Explore todas as
                  vagas ou crie seu perfil gratuito para receber recomendações.
                </p>
                <Link
                  href="/vagas"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-10 gap-2 px-4"
                  )}
                >
                  Explorar vagas abertas
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
