"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import { MembersTable } from "@/components/company/equipe/members-table";
import { InviteQuickForm } from "@/components/company/equipe/invite-quick-form";
import { Button } from "@/components/ui/button";
import {
  listCompanyMembers,
  listCompanyInvitations,
  type CompanyMember,
  type CompanyInvitation,
} from "@/lib/company-api";

export default function EquipePage() {
  const params = useParams<{ companyId: string }>();
  const [members, setMembers] = React.useState<CompanyMember[]>([]);
  const [invitations, setInvitations] = React.useState<CompanyInvitation[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [showInvite, setShowInvite] = React.useState(false);

  const reload = React.useCallback(async () => {
    try {
      const [m, i] = await Promise.all([
        listCompanyMembers(params.companyId),
        listCompanyInvitations(params.companyId).catch(() => []),
      ]);
      setMembers(m);
      setInvitations(i);
    } catch {
      toast.error("Não foi possível carregar a equipe.");
    } finally {
      setLoading(false);
    }
  }, [params.companyId]);

  React.useEffect(() => {
    let active = true;

    async function fetchTeam() {
      try {
        const [m, i] = await Promise.all([
          listCompanyMembers(params.companyId),
          listCompanyInvitations(params.companyId).catch(() => []),
        ]);
        if (active) {
          setMembers(m);
          setInvitations(i);
        }
      } catch {
        if (active) toast.error("Não foi possível carregar a equipe.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchTeam();
    return () => { active = false; };
  }, [params.companyId]);

  const pendingCount = invitations.filter((i) => i.status === "pending").length;

  return (
    <CompanyLayout title="Equipe e papéis">
      <div className="flex flex-col gap-gutter-lg">
        <section className="rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-navy-900">
              Convidar novo membro
            </h2>
            {!showInvite && (
              <Button type="button" onClick={() => setShowInvite(true)}>
                Novo convite
              </Button>
            )}
          </div>
          {showInvite ? (
            <InviteQuickForm
              companyId={params.companyId}
              onCreated={() => {
                setShowInvite(false);
                reload();
              }}
              onCancel={() => setShowInvite(false)}
            />
          ) : (
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Convide colegas para colaborar na operação de recrutamento. Cada convite expira em 7 dias.
            </p>
          )}
        </section>

        <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
          <header className="flex items-center justify-between border-b border-light-outline-variant px-5 py-4">
            <h2 className="font-headline text-headline-sm text-navy-900">
              Membros ativos ({members.length})
            </h2>
            <span className="font-body text-body-sm tabular-nums text-light-on-surface-variant">
              {pendingCount > 0
                ? `${pendingCount} convite(s) pendente(s)`
                : "Sem convites pendentes"}
            </span>
          </header>
          {loading ? (
            <p className="px-gutter-lg py-6 font-body text-body-sm text-light-on-surface-variant">
              Carregando...
            </p>
          ) : members.length === 0 ? (
            <p className="px-gutter-lg py-6 font-body text-body-sm text-light-on-surface-variant">
              Nenhum membro encontrado.
            </p>
          ) : (
            <MembersTable
              companyId={params.companyId}
              members={members}
              onChanged={reload}
            />
          )}
        </section>
      </div>
    </CompanyLayout>
  );
}
