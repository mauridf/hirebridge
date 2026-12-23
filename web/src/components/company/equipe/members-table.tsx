"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  updateMemberRole,
  removeMember,
  rolePermissionsDescription,
  type CompanyMember,
  type CompanyRole,
} from "@/lib/company-api";
import { RoleBadge } from "./role-badge";

interface MembersTableProps {
  companyId: string;
  members: CompanyMember[];
  onChanged: () => void;
}

const ROLE_OPTIONS: CompanyRole[] = ["owner", "admin", "recruiter", "viewer"];

export function MembersTable({ companyId, members, onChanged }: MembersTableProps) {
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function handleRoleChange(member: CompanyMember, newRole: CompanyRole) {
    if (newRole === member.role) return;
    setBusyId(member.userId);
    try {
      await updateMemberRole(companyId, member.userId, newRole);
      toast.success(`Papel de ${member.fullName} atualizado para ${newRole}.`);
      onChanged();
    } catch {
      toast.error("Não foi possível atualizar o papel.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(member: CompanyMember) {
    if (!window.confirm(`Remover ${member.fullName} da equipe?`)) return;
    setBusyId(member.userId);
    try {
      await removeMember(companyId, member.userId);
      toast.success(`${member.fullName} foi removido.`);
      onChanged();
    } catch {
      toast.error("Não foi possível remover o membro.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant">
            <th scope="col" className="px-4 py-3 font-label text-label-md">Membro</th>
            <th scope="col" className="px-4 py-3 font-label text-label-md">Papel</th>
            <th scope="col" className="px-4 py-3 font-label text-label-md">Permissões</th>
            <th scope="col" className="px-4 py-3 text-right font-label text-label-md">Ação</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-light-outline-variant">
          {members.map((m) => {
            const isSelf = m.isCurrentUser;
            const disabled = busyId === m.userId || isSelf;
            return (
              <tr key={m.userId}>
                <td className="px-4 py-3.5">
                  <div className="flex flex-col">
                    <span className="font-label text-label-lg text-navy-900">{m.fullName}</span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">{m.email}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-2">
                    <RoleBadge role={m.role} />
                    {!isSelf && (
                      <select
                        aria-label={`Alterar papel de ${m.fullName}`}
                        value={m.role}
                        disabled={disabled}
                        onChange={(e) => handleRoleChange(m, e.target.value as CompanyRole)}
                        className="rounded border border-light-outline bg-light-surface px-2 py-1 font-body text-body-sm text-light-on-surface focus:border-bridge-500 focus:outline-none"
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3.5 font-body text-body-sm text-light-on-surface-variant">
                  {rolePermissionsDescription(m.role)}
                </td>
                <td className="px-4 py-3.5 text-right">
                  {isSelf ? (
                    <span className="font-body text-body-sm text-light-on-surface-variant">Você</span>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={disabled}
                      onClick={() => handleRemove(m)}
                    >
                      {busyId === m.userId ? "Removendo..." : "Remover"}
                    </Button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
