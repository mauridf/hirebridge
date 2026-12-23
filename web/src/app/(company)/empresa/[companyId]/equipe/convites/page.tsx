"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { CompanyLayout } from "@/components/company/company-layout";
import { InviteBatchForm } from "@/components/company/equipe/invite-batch-form";
import { InvitationsPendingTable } from "@/components/company/equipe/invitations-pending-table";
import { InvitationsHistoryTable } from "@/components/company/equipe/invitations-history-table";
import {
  listCompanyInvitations,
  type CompanyInvitation,
} from "@/lib/company-api";

export default function ConvitesPage() {
  const params = useParams<{ companyId: string }>();
  const [invitations, setInvitations] = React.useState<CompanyInvitation[]>([]);
  const [loading, setLoading] = React.useState(true);

  const reload = React.useCallback(async () => {
    try {
      const i = await listCompanyInvitations(params.companyId);
      setInvitations(i);
    } catch {
      toast.error("Não foi possível carregar os convites.");
    } finally {
      setLoading(false);
    }
  }, [params.companyId]);

  React.useEffect(() => {
    let active = true;

    async function fetchInvitations() {
      try {
        const i = await listCompanyInvitations(params.companyId);
        if (active) setInvitations(i);
      } catch {
        if (active) toast.error("Não foi possível carregar os convites.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchInvitations();
    return () => { active = false; };
  }, [params.companyId]);

  const pendingCount = invitations.filter((i) => i.status === "pending").length;

  return (
    <CompanyLayout title="Convites da equipe">
      <div className="flex flex-col gap-gutter-lg">
        <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-headline-sm text-navy-900">
                Enviar novo convite
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Convites expiram em 7 dias. Você pode convidar vários e-mails de uma vez.
              </p>
            </div>
            <span className="inline-flex rounded-full bg-light-primary-container px-3 py-1 font-label text-label-sm tabular-nums text-light-on-primary-container">
              {pendingCount} pendente(s)
            </span>
          </div>
          <InviteBatchForm companyId={params.companyId} onCreated={reload} />
        </section>

        <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
          <div className="border-b border-light-outline-variant px-gutter-lg py-4">
            <h2 className="font-title text-title-lg text-navy-900">
              Convites pendentes ({pendingCount})
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Aguardando aceite do link enviado por e-mail.
            </p>
          </div>
          {loading ? (
            <p className="px-gutter-lg py-6 font-body text-body-sm text-light-on-surface-variant">
              Carregando...
            </p>
          ) : (
            <InvitationsPendingTable
              companyId={params.companyId}
              invitations={invitations}
              onChanged={reload}
            />
          )}
        </section>

        <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface">
          <div className="border-b border-light-outline-variant px-gutter-lg py-4">
            <h2 className="font-title text-title-lg text-navy-900">Histórico recente</h2>
          </div>
          {loading ? (
            <p className="px-gutter-lg py-6 font-body text-body-sm text-light-on-surface-variant">
              Carregando...
            </p>
          ) : (
            <InvitationsHistoryTable invitations={invitations} />
          )}
        </section>
      </div>
    </CompanyLayout>
  );
}
