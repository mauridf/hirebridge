"use client";

import * as React from "react";
import Link from "next/link";
import { Send, FileCheck2, Eye } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { getProfile, type CandidateProfile } from "@/lib/candidate-api";

export default function CandidateHomePage() {
  const { user } = useAuth();
  const [profile, setProfile] = React.useState<CandidateProfile | null>(null);

  React.useEffect(() => {
    (async () => {
      try {
        const p = await getProfile();
        setProfile(p);
      } catch {
        // sem perfil ainda
      }
    })();
  }, []);

  const firstName = (user?.fullName ?? "Candidato").split(" ")[0];
  const completeness = profile?.completeness ?? 0;
  const atsScore = profile?.atsScore ?? 0;

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="flex max-w-xl flex-col gap-2">
          <h2 className="font-headline text-headline-md text-navy-900">Olá, {firstName}</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Seu perfil está <strong className="tabular-nums text-light-on-surface">{completeness}% completo</strong>. Complete as seções para aumentar seu match.
          </p>
          <div className="mt-1 h-2 w-full max-w-sm rounded-full bg-light-surface-container">
            <div className="h-2 rounded-full bg-bridge-500" style={{ width: `${completeness}%` }} />
          </div>
        </div>
        <Link href="/app/perfil" className="inline-flex items-center justify-center rounded bg-light-primary px-5 py-2.5 font-label text-label-lg text-light-on-primary hover:bg-bridge-600">
          Completar perfil
        </Link>
      </section>

      <section className="grid grid-cols-1 gap-gutter-lg md:grid-cols-3">
        <article className="flex h-full flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-6 shadow-sm">
          <header className="flex items-center justify-between">
            <h3 className="font-title text-title-md text-light-on-surface-variant">Candidaturas</h3>
            <Send className="h-4 w-4 text-bridge-500" />
          </header>
          <div className="flex items-baseline gap-3">
            <p className="font-headline text-headline-lg tabular-nums text-light-on-surface">0</p>
            <span className="font-body text-body-sm text-light-on-surface-variant">0 entrevistas agendadas</span>
          </div>
        </article>

        <article className="flex h-full flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-6 shadow-sm">
          <header className="flex items-center justify-between">
            <h3 className="font-title text-title-md text-light-on-surface-variant">Score ATS</h3>
            <FileCheck2 className="h-4 w-4 text-success" />
          </header>
          <div className="flex items-baseline gap-3">
            <p className="font-headline text-headline-lg tabular-nums text-light-on-surface">{atsScore}</p>
            <span className="font-body text-body-sm text-bridge-700">Gere um currículo para calcular</span>
          </div>
        </article>

        <article className="flex h-full flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-6 shadow-sm">
          <header className="flex items-center justify-between">
            <h3 className="font-title text-title-md text-light-on-surface-variant">Visualizações</h3>
            <Eye className="h-4 w-4 text-coral-500" />
          </header>
          <div className="flex items-baseline gap-3">
            <p className="font-headline text-headline-lg tabular-nums text-light-on-surface">0</p>
            <span className="font-body text-body-sm text-light-on-surface-variant">nos últimos 7 dias</span>
          </div>
        </article>
      </section>

      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-headline-sm text-navy-900">Próximos passos</h2>
          <Link href="/app/perfil" className="font-label text-label-md text-bridge-700 hover:underline">Ver perfil</Link>
        </div>
        <div className="divide-y divide-light-outline-variant">
          <Link href="/app/perfil/experiencias" className="flex items-center justify-between px-2 py-3.5 hover:bg-light-surface-container-low">
            <div>
              <p className="font-title text-title-md text-light-on-surface">Adicionar experiências</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">Suas experiências alimentam o currículo e o match.</p>
            </div>
            <span className="rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm text-light-on-primary-container">+20%</span>
          </Link>
          <Link href="/app/perfil/skills" className="flex items-center justify-between px-2 py-3.5 hover:bg-light-surface-container-low">
            <div>
              <p className="font-title text-title-md text-light-on-surface">Cadastrar skills e idiomas</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">Melhora o score ATS e o match explicável.</p>
            </div>
            <span className="rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm text-light-on-primary-container">+20%</span>
          </Link>
          <Link href="/app/curriculos" className="flex items-center justify-between px-2 py-3.5 hover:bg-light-surface-container-low">
            <div>
              <p className="font-title text-title-md text-light-on-surface">Gerar currículo ATS</p>
              <p className="font-body text-body-sm text-light-on-surface-variant">PDF e DOCX em uma coluna, legível por ATS.</p>
            </div>
            <span className="rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm text-light-on-primary-container">Novo</span>
          </Link>
        </div>
      </section>
    </div>
  );
}