"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { apiFetch, ApiException } from "@/lib/api";
import { roleLabel } from "@/lib/company-api";

interface CompanySummary {
  id: string;
  name: string;
  slug: string;
  role: "owner" | "admin" | "recruiter" | "viewer";
  activeJobs?: number;
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export default function SelecionarEmpresaPage() {
  const router = useRouter();
  const { user, setSession } = useAuth();
  const [companies, setCompanies] = React.useState<CompanySummary[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiFetch<{ data: CompanySummary[] }>("/api/v1/companies");
        if (!cancelled) setCompanies(data.data ?? []);
      } catch (err) {
        if (err instanceof ApiException && err.error.status === 404) {
          // Endpoint ainda não existe (E07/E08) — lista vazia
          if (!cancelled) setCompanies([]);
        } else if (!cancelled) {
          setError("Não foi possível carregar suas empresas.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function enterCompany(company: CompanySummary) {
    setError(null);
    try {
      const result = await apiFetch<{ accessToken: string; expiresIn: number }>(
        "/api/v1/auth/switch-context",
        {
          method: "POST",
          body: JSON.stringify({ companyId: company.id }),
        }
      );
      setSession(result.accessToken, {
        id: user?.id ?? "",
        fullName: user?.fullName ?? "",
        email: user?.email ?? "",
        isSuperAdmin: user?.isSuperAdmin ?? false,
      });
      router.push(`/empresa/${company.id}/inicio`);
    } catch {
      setError("Não foi possível entrar na empresa.");
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-light-surface-container-low p-gutter-lg">
      <header className="mx-auto flex w-full max-w-300 items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
        >
          <svg width="32" height="24" viewBox="0 0 32 24" fill="none" aria-hidden="true">
            <path d="M3 20C3 10.611 8.82 3 16 3C23.18 3 29 10.611 29 20" stroke="#00A6A6" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M9 20C9 14.477 12.134 10 16 10C19.866 10 23 14.477 23 20" stroke="#0B1B33" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <span className="font-headline text-headline-sm text-navy-900">
            HireBridge
          </span>
        </Link>
        {user && (
          <span className="font-label text-label-md text-light-on-surface-variant">
            {user.fullName}
          </span>
        )}
      </header>

      <main className="mx-auto my-gutter-xl w-full max-w-lg">
        <section className="flex flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl shadow-sm">
          <header className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-md text-navy-900">
              Selecione a empresa que deseja gerenciar
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Cada empresa possui dados e permissões totalmente isolados.
            </p>
          </header>

          {isLoading ? (
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Carregando empresas...
            </p>
          ) : companies.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Nenhuma empresa encontrada. Crie uma nova empresa para começar.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {companies.map((company) => (
                <div
                  key={company.id}
                  className="flex items-center justify-between gap-4 rounded-md border border-light-outline-variant p-4 transition-colors duration-state-change hover:border-bridge-500"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded bg-navy-900 font-headline text-title-md text-dark-on-surface">
                      {initials(company.name)}
                    </div>
                    <div>
                      <p className="font-title text-title-md text-navy-900">
                        {company.name}
                      </p>
                      <p className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
                        {roleLabel(company.role)} · {company.activeJobs ?? 0} vagas ativas
                      </p>
                    </div>
                  </div>
                  <Button size="sm" onClick={() => enterCompany(company)}>
                    Entrar
                  </Button>
                </div>
              ))}
            </div>
          )}

          {error && (
            <p role="alert" className="font-body text-body-sm text-danger">
              {error}
            </p>
          )}

          <footer className="border-t border-light-outline-variant pt-4">
            <Link
              href="/cadastro/empresa"
              className="inline-flex items-center gap-1.5 font-label text-label-md text-bridge-700 hover:underline"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Criar nova empresa</span>
            </Link>
          </footer>
        </section>
      </main>

      <footer className="text-center font-body text-body-sm text-light-on-surface-variant">
        <span>
          Isolamento multiempresa ativo · HireBridge by Sunkanmi Solutions
        </span>
      </footer>
    </div>
  );
}