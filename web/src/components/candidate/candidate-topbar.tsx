"use client";

import { Bell, ChevronDown } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function CandidateTopbar() {
  const { user } = useAuth();
  const name = user?.fullName ?? "Candidato";

  return (
    <header className="flex h-16 items-center justify-between gap-gutter-md border-b border-light-outline-variant bg-light-surface px-gutter-xl">
      <h1 className="font-headline text-headline-sm text-navy-900">Meu perfil</h1>
      <div className="flex items-center gap-gutter-md">
        <button
          type="button"
          aria-label="Notificações (3 não lidas)"
          className="relative inline-flex h-10 w-10 items-center justify-center rounded text-light-on-surface-variant hover:bg-light-surface-container"
        >
          <Bell className="h-4 w-4" />
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-coral-500 px-1.5 font-label text-label-sm tabular-nums text-light-on-secondary"
          >
            3
          </span>
        </button>
        <div className="flex items-center gap-2.5 border-l border-light-outline-variant pl-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-light-primary-container font-label text-label-md text-light-on-primary-container">
            {initials(name)}
          </div>
          <span className="font-label text-label-lg text-light-on-surface">{name}</span>
          <ChevronDown className="h-4 w-4 text-light-on-surface-variant" />
        </div>
      </div>
    </header>
  );
}