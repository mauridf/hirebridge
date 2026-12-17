import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PublicLayout } from "@/components/layout/public-layout";

export default function HomePage() {
  return (
    <PublicLayout>
      <section className="mx-auto max-w-5xl px-4 py-24 text-center sm:px-6 lg:px-8">
        <h1 className="font-headline text-display-lg text-navy-900">
          A ponte entre talento e oportunidade
        </h1>
        <p className="mx-auto mt-6 max-w-2xl font-body text-body-lg text-ink-500">
          Publique vagas com uma landing page profissional, receba candidatos
          organizados e contrate mais rápido. Do outro lado, construa um
          currículo que passa nos filtros automáticos.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/cadastro/empresa"
            className={buttonVariants({ size: "lg" })}
          >
            Sou empresa
          </Link>
          <Link
            href="/cadastro/candidato"
            className={buttonVariants({ size: "lg", variant: "outline" })}
          >
            Sou candidato
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}