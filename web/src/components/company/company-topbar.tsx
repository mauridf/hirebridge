"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";

interface CompanyTopbarProps {
  title: string;
  companyId?: string;
}

function initials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

export function CompanyTopbar({ title, companyId }: CompanyTopbarProps) {
  const { user } = useAuth();
  const name = user?.fullName ?? "Usuário";

  return (
    <header className="flex h-16 items-center justify-between gap-gutter-md border-b border-light-outline-variant bg-light-surface px-gutter-lg">
      <h1 className="font-headline text-headline-sm text-navy-900">{title}</h1>
      <div className="flex items-center gap-gutter-sm">
        {companyId && (
          <Link
            href={`/empresa/${companyId}/vagas/nova`}
            className="inline-flex items-center gap-1.5 rounded bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary transition-colors hover:bg-bridge-600"
          >
            <Plus className="h-4 w-4" /> Nova vaga
          </Link>
        )}
        <div className="flex items-center gap-2 border-l border-light-outline-variant pl-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 font-label text-label-sm text-dark-on-surface">
            {initials(name)}
          </div>
          <span className="font-label text-label-md text-light-on-surface">{name}</span>
        </div>
      </div>
    </header>
  );
}
