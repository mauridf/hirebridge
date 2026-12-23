"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  deleteInvitation,
  resendInvitation,
  invitationStatusColor,
  formatRelativeExpiry,
  roleLabel,
  type CompanyInvitation,
} from "@/lib/company-api";
import { cn } from "@/lib/utils";

interface InvitationsPendingTableProps {
  companyId: string;
  invitations: CompanyInvitation[];
  onChanged: () => void;
}

export function InvitationsPendingTable({
  companyId,
  invitations,
  onChanged,
}: InvitationsPendingTableProps) {
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function handleResend(inv: CompanyInvitation) {
    setBusyId(inv.id);
    try {
      await resendInvitation(companyId, inv.id);
      toast.success("Convite reenviado.");
      onChanged();
    } catch {
      toast.error("Não foi possível reenviar o convite.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(inv: CompanyInvitation) {
    if (!window.confirm(`Revogar o convite de ${inv.email}?`)) return;
    setBusyId(inv.id);
    try {
      await deleteInvitation(companyId, inv.id);
      toast.success("Convite revogado.");
      onChanged();
    } catch {
      toast.error("Não foi possível revogar o convite.");
    } finally {
      setBusyId(null);
    }
  }

  const pending = invitations.filter((i) => i.status === "pending");

  if (pending.length === 0) {
    return (
      <p className="px-gutter-lg py-6 font-body text-body-md text-light-on-surface-variant">
        Nenhum convite pendente no momento.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
            <th className="px-gutter-lg py-3 font-label text-label-md text-light-on-surface-variant">Convidado</th>
            <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Papel</th>
            <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Enviado por</th>
            <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Expira em</th>
            <th className="px-gutter-lg py-3 text-right font-label text-label-md text-light-on-surface-variant">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-light-outline-variant">
          {pending.map((inv) => (
            <tr key={inv.id}>
              <td className="px-gutter-lg py-3.5">
                <p className="font-label text-label-lg text-navy-900">{inv.email}</p>
                {inv.department && (
                  <p className="font-body text-body-sm text-light-on-surface-variant">{inv.department}</p>
                )}
              </td>
              <td className="px-4 py-3.5">
                <span className={cn(
                  "inline-flex rounded-full px-2.5 py-0.5 font-label text-label-sm",
                  "bg-light-primary-container text-light-on-primary-container"
                )}>
                  {roleLabel(inv.role)}
                </span>
              </td>
              <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant">
                {inv.invitedByName ?? inv.invitedByEmail ?? "—"}
              </td>
              <td className="px-4 py-3.5">
                <span className={cn(
                  "inline-flex rounded-full px-2.5 py-0.5 font-mono text-mono-md tabular-nums",
                  invitationStatusColor(inv.status)
                )}>
                  {formatRelativeExpiry(inv.expiresAt)}
                </span>
              </td>
              <td className="px-gutter-lg py-3.5 text-right">
                <div className="inline-flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busyId === inv.id}
                    onClick={() => handleResend(inv)}
                  >
                    Reenviar
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busyId === inv.id}
                    onClick={() => handleDelete(inv)}
                  >
                    Revogar
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
