"use client";

import * as React from "react";
import { roleLabel, type CompanyRole } from "@/lib/company-api";
import { cn } from "@/lib/utils";

interface PermissionRow {
  module: string;
  description: string;
  allowed: Record<CompanyRole, boolean>;
}

const ROLES: CompanyRole[] = ["owner", "admin", "recruiter", "viewer"];

const PERMISSIONS: PermissionRow[] = [
  {
    module: "Publicar e editar vagas",
    description: "Criar novas posições, pausar e alterar etapas do funil",
    allowed: { owner: true, admin: true, recruiter: true, viewer: false },
  },
  {
    module: "Visualizar pretensão salarial e dados sensíveis",
    description: "Acesso a salário desejado, telefone e e-mail do candidato",
    allowed: { owner: true, admin: true, recruiter: true, viewer: false },
  },
  {
    module: "Enviar propostas salariais",
    description: "Emitir cartas-proposta formais e acompanhar aceite",
    allowed: { owner: true, admin: true, recruiter: true, viewer: false },
  },
  {
    module: "Gerenciar equipe e convites",
    description: "Convidar membros, alterar papéis e revogar acesso",
    allowed: { owner: true, admin: true, recruiter: false, viewer: false },
  },
  {
    module: "Plano, faturamento e API/Webhooks",
    description: "Trocar assinatura, baixar NF-e e gerar chaves de integração",
    allowed: { owner: true, admin: false, recruiter: false, viewer: false },
  },
  {
    module: "Moderar e remover conteúdo da landing",
    description: "Editar textos, benefícios e publicar alterações",
    allowed: { owner: true, admin: true, recruiter: false, viewer: false },
  },
];

export function PermissionsMatrix() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
            <th className="px-gutter-lg py-3 font-label text-label-md text-light-on-surface-variant">
              Módulo / Ação
            </th>
            {ROLES.map((r) => (
              <th
                key={r}
                className="px-4 py-3 text-center font-label text-label-md text-light-on-surface-variant"
              >
                {roleLabel(r)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-light-outline-variant">
          {PERMISSIONS.map((row) => (
            <tr key={row.module}>
              <td className="px-gutter-lg py-3.5">
                <p className="font-label text-label-lg text-navy-900">{row.module}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">{row.description}</p>
              </td>
              {ROLES.map((r) => (
                <td key={r} className="px-4 py-3.5 text-center">
                  <input
                    type="checkbox"
                    checked={row.allowed[r]}
                    disabled
                    title="Papéis personalizados — Fase 3"
                    aria-label={`${roleLabel(r)} pode ${row.module}`}
                    className={cn(
                      "h-4 w-4 rounded border-light-outline",
                      row.allowed[r] ? "text-bridge-700" : "text-light-outline",
                      "cursor-not-allowed opacity-70"
                    )}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
