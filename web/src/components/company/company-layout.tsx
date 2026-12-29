"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { CompanySidebar } from "./company-sidebar";
import { CompanyTopbar } from "./company-topbar";
import {
  getCompany,
  getCompanyDashboard,
  listMyCompanies,
  roleLabel,
  type CompanyDetail,
} from "@/lib/company-api";
import { useAuth } from "@/components/providers/auth-provider";

interface CompanyLayoutProps {
  title: string;
  children: React.ReactNode;
}

export function CompanyLayout({ title, children }: CompanyLayoutProps) {
  const params = useParams<{ companyId?: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [company, setCompany] = React.useState<CompanyDetail | null>(null);
  const [activeJobs, setActiveJobs] = React.useState(0);
  const [role, setRole] = React.useState("Owner");
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;

    (async () => {
      try {
        const companyId = params.companyId;
        if (!companyId) {
          // Sem empresa na URL: descobre a primeira empresa do usuário via API autenticada.
          try {
            const list = await listMyCompanies();
            const first = list[0];
            if (first) {
              router.replace(`/empresa/${first.id}/inicio`);
              return;
            }
          } catch {
            // cai no redirecionamento para o seletor
          }
          router.replace("/selecionar-empresa");
          return;
        }
        const [c, d, mine] = await Promise.all([
          getCompany(companyId),
          getCompanyDashboard(companyId).catch(() => null),
          listMyCompanies().catch(() => []),
        ]);
        if (!active) return;
        setCompany(c);
        setActiveJobs(d?.jobs.active ?? 0);
        if (user?.isSuperAdmin) {
          setRole("Superadmin");
        } else {
          const entry = mine.find((m) => m.id === companyId);
          setRole(entry ? roleLabel(entry.role) : "Owner");
        }
      } catch {
        if (active) toast.error("Não foi possível carregar a empresa.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [params.companyId, router, user?.isSuperAdmin]);

  if (loading || !company) {
    return <p className="p-gutter-xl font-body text-body-sm text-light-on-surface-variant">Carregando empresa...</p>;
  }

  return (
    <div className="flex min-h-screen bg-light-surface-container">
      <CompanySidebar company={company} activeJobs={activeJobs} role={role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <CompanyTopbar title={title} companyId={company.id} />
        <main className="w-full max-w-300 p-gutter-xl">{children}</main>
      </div>
    </div>
  );
}
