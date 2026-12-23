"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import { PermissionsMatrix } from "@/components/company/equipe/permissions-matrix";
import { RoleBadge } from "@/components/company/equipe/role-badge";
import { Button } from "@/components/ui/button";
import {
  listCompanyMembers,
  rolePermissionsDescription,
  type CompanyMember,
  type CompanyRole,
} from "@/lib/company-api";

const ROLE_ORDER: CompanyRole[] = ["owner", "admin", "recruiter", "viewer"];

const ROLE_SUMMARY: Record<CompanyRole, string> = {
  owner: "Acesso irrestrito, incluindo faturamento, plano e exclusão da conta.",
  admin: "Gerencia equipe, vagas, integrações e configurações LGPD.",
  recruiter: "Opera vagas, triagem, banco de talentos, entrevistas e propostas.",
  viewer: "Somente leitura de vagas, candidaturas e relatórios.",
};

export default function PermissoesPage() {
  const params = useParams<{ companyId: string }>();
  const [members, setMembers] = React.useState<CompanyMember[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    (async () => {
      try {
        const m = await listCompanyMembers(params.companyId);
        setMembers(m);
      } catch {
        toast.error("Não foi possível carregar os membros.");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.companyId]);

  function countByRole(role: CompanyRole): number {
    return members.filter((m) => m.role === role).length;
  }

  return (
    <CompanyLayout title="Papéis e permissões">
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-sm text-navy-900">
              Matriz de papéis e permissões
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Controle o que cada função pode visualizar, editar ou aprovar na empresa.
            </p>
          </div>
          <Button
            type="button"
            disabled
            title="Papéis personalizados — Fase 3"
          >
            Criar papel personalizado
          </Button>
        </div>

        <section className="grid grid-cols-1 gap-gutter-md md:grid-cols-4">
          {ROLE_ORDER.map((role) => (
            <div
              key={role}
              className="flex flex-col gap-1.5 rounded-md border border-light-outline-variant bg-light-surface p-4"
            >
              <div className="flex items-center justify-between">
                <RoleBadge role={role} />
                <span className="inline-flex rounded-full bg-light-surface-container px-2 py-0.5 font-label text-label-sm tabular-nums text-light-on-surface-variant">
                  {loading ? "…" : `${countByRole(role)} membro(s)`}
                </span>
              </div>
              <p className="text-balance font-body text-body-sm text-light-on-surface-variant">
                {ROLE_SUMMARY[role]}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {rolePermissionsDescription(role)}
              </p>
            </div>
          ))}
        </section>

        <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
          <div className="flex items-center justify-between border-b border-light-outline-variant px-gutter-lg py-4">
            <h3 className="font-title text-title-lg text-navy-900">Permissões por módulo</h3>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              O papel Owner possui todas as permissões bloqueadas como ativas
            </span>
          </div>
          <PermissionsMatrix />
        </section>
      </div>
    </CompanyLayout>
  );
}
