"use client";

import * as React from "react";
import {
  invitationStatusLabel,
  invitationStatusColor,
  formatDateBR,
  roleLabel,
  type CompanyInvitation,
} from "@/lib/company-api";
import { cn } from "@/lib/utils";

interface InvitationsHistoryTableProps {
  invitations: CompanyInvitation[];
}

export function InvitationsHistoryTable({ invitations }: InvitationsHistoryTableProps) {
  const history = invitations.filter((i) => i.status !== "pending");

  if (history.length === 0) {
    return (
      <p className="px-gutter-lg py-6 font-body text-body-md text-light-on-surface-variant">
        Nenhum convite no histórico.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
            <th className="px-gutter-lg py-3 font-label text-label-md text-light-on-surface-variant">E-mail</th>
            <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Papel</th>
            <th className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Data</th>
            <th className="px-gutter-lg py-3 font-label text-label-md text-light-on-surface-variant">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-light-outline-variant">
          {history.map((inv) => (
            <tr key={inv.id}>
              <td className="px-gutter-lg py-3 font-body text-body-md text-navy-900">{inv.email}</td>
              <td className="px-4 py-3 font-body text-body-md text-light-on-surface-variant">
                {roleLabel(inv.role)}
              </td>
              <td className="px-4 py-3 font-mono text-mono-md tabular-nums text-light-on-surface-variant">
                {formatDateBR(inv.acceptedAt ?? inv.createdAt)}
              </td>
              <td className="px-gutter-lg py-3">
                <span className={cn(
                  "inline-flex rounded-full px-2.5 py-0.5 font-label text-label-sm",
                  invitationStatusColor(inv.status)
                )}>
                  {invitationStatusLabel(inv.status)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
