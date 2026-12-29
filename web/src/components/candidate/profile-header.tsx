"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { CandidateProfile } from "@/lib/candidate-api";

interface ProfileHeaderProps {
  profile: CandidateProfile;
  fullName: string;
}

const TABS = [
  { href: "/app/perfil", label: "Dados pessoais" },
  { href: "/app/perfil/experiencias", label: "Experiências" },
  { href: "/app/perfil/formacao", label: "Formação" },
  { href: "/app/perfil/skills", label: "Skills e idiomas" },
  { href: "/app/perfil/preferencias", label: "Preferências de vaga" },
  { href: "/app/perfil/privacidade", label: "Privacidade" },
];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function ProfileHeader({ profile, fullName }: ProfileHeaderProps) {
  const pathname = usePathname();

  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-light-primary-container font-headline text-headline-md text-light-on-primary-container">
            {initials(fullName)}
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-md text-navy-900">{fullName}</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {profile.headline ?? "Adicione seu título profissional"}
              {profile.city && profile.state ? ` · ${profile.city}, ${profile.state}` : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className="inline-flex rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm tabular-nums text-light-on-primary-container">
            Perfil {profile.completeness}% completo
          </span>
          {profile.visibility === "public" && (
            <Link href="/app/perfil-publico" className="font-label text-label-md text-bridge-700 hover:underline">
              Ver perfil público
            </Link>
          )}
        </div>
      </section>

      <nav aria-label="Seções do perfil" className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3">
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded px-3.5 py-1.5 font-label text-label-md",
                active
                  ? "bg-light-primary-container text-light-on-primary-container"
                  : "text-light-on-surface-variant hover:bg-light-surface"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}