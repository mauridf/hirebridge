"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { CompanySidebar } from "./company-sidebar";
import { CompanyTopbar } from "./company-topbar";
import { getCompany, getCompanyDashboard, type CompanyDetail } from "@/lib/company-api";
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
  const [role, setRole] = React.useState("owner");
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      try {
        const companyId = params.companyId;
        if (!companyId) {
          // Tenta pegar a empresa ativa do usuário (via /companies)
          const listRes = await fetch("/api/v1/companies", { credentials: "include" });
          if (listRes.ok) {
            const list = await listRes.json();
            const first = list?.data?.[0];
            if (first) {
              router.replace(`/empresa/${first.id}/inicio`);
              return;
            }
          }
          router.replace("/selecionar-empresa");
          return;
        }
        const [c, d] = await Promise.all([getCompany(companyId), getCompanyDashboard(companyId).catch(() => null)]);
        setCompany(c);
        setActiveJobs(d?.jobs.active ?? 0);
        setRole(user?.isSuperAdmin ? "superadmin" : "owner");
      } catch {
        toast.error("Não foi possível carregar a empresa.");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.companyId, router, user?.isSuperAdmin]);

  if (loading || !company) {
    return <p className="p-gutter-xl font-body text-body-sm text-light-on-surface-variant">Carregando empresa...</p>;
  }

  return (
    <div className="flex min-h-screen bg-light-surface-container">
      <CompanySidebar company={company} activeJobs={activeJobs} role={role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <CompanyTopbar title={title} />
        <main className="w-full max-w-[1200px] p-gutter-xl">{children}</main>
      </div>
    </div>
  );
}