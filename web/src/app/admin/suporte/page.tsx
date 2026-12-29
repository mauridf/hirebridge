"use client";

import * as React from "react";
import Link from "next/link";
import {
  AdminPageHeader,
  EmptyState,
  Panel,
  buttonClasses,
} from "@/components/admin/admin-ui";
import { useAdminData } from "@/components/admin/hooks";
import { listAdminSettings, type AdminSetting } from "@/lib/admin-api";

const DEFAULT_SUPPORT_EMAIL = "suporte@hirebridge.com.br";
const DEFAULT_DPO_EMAIL = "privacidade@hirebridge.com.br";

function readStringSetting(
  settings: AdminSetting[] | null,
  key: string,
  fallback: string
): string {
  const setting = settings?.find((item) => item.key === key);
  if (!setting) return fallback;
  try {
    const parsed: unknown = JSON.parse(setting.valueJson);
    if (typeof parsed === "string" && parsed.trim()) return parsed.trim();
    return fallback;
  } catch {
    const cleaned = setting.valueJson.replace(/^"|"$/g, "").trim();
    return cleaned || fallback;
  }
}

const RESOURCE_LINKS = [
  {
    href: "/admin/configuracoes",
    title: "Configurações da plataforma",
    description: "Chaves globais como e-mails de suporte, DPO e chaves de integração.",
  },
  {
    href: "/admin/integracoes",
    title: "Webhooks e integrações globais",
    description: "Destinos de webhook e ativação de provedores externos.",
  },
  {
    href: "/admin/feature-flags",
    title: "Feature flags",
    description: "Rollout progressivo e audiência das funcionalidades.",
  },
  {
    href: "/admin/auditoria",
    title: "Log de auditoria",
    description: "Rastreamento imutável de ações administrativas.",
  },
  {
    href: "/admin/saude",
    title: "Saúde técnica",
    description: "Status dos serviços, latência e taxa de erro.",
  },
  {
    href: "/admin/lgpd",
    title: "Fila LGPD",
    description: "Solicitações de titulares com prazo legal de 15 dias.",
  },
];

export default function AdminSuportePage() {
  const settings = useAdminData(() => listAdminSettings().catch(() => null), []);
  const supportEmail = readStringSetting(settings.data ?? null, "support_email", DEFAULT_SUPPORT_EMAIL);
  const dpoEmail = readStringSetting(settings.data ?? null, "dpo_email", DEFAULT_DPO_EMAIL);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <AdminPageHeader
        title="Suporte e recursos"
        subtitle="Contatos operacionais e atalhos para as áreas de administração da plataforma."
      />

      <div className="grid gap-gutter-lg lg:grid-cols-2">
        <Panel title="Contato do suporte" description="Canal para dúvidas operacionais e incidentes">
          <p className="font-body text-body-md text-dark-on-surface-variant">
            Use o e-mail abaixo para acionar o time responsável pela operação da plataforma.
          </p>
          <a
            href={`mailto:${supportEmail}`}
            className="mt-3 inline-flex items-center gap-2 font-headline text-title-lg text-dark-primary hover:underline"
          >
            {supportEmail}
          </a>
          <p className="mt-2 font-body text-body-sm text-dark-on-surface-variant">
            Valor carregado da configuração{" "}
            <code className="font-mono text-[12px]">support_email</code>. Altere em{" "}
            <Link href="/admin/configuracoes" className="text-dark-primary hover:underline">
              Configurações
            </Link>
            .
          </p>
        </Panel>

        <Panel
          title="Encarregado de dados (DPO)"
          description="Canal para titulares e solicitações LGPD"
        >
          <p className="font-body text-body-md text-dark-on-surface-variant">
            Solicitações de acesso, portabilidade, correção ou exclusão de dados devem ser
            encaminhadas ao encarregado.
          </p>
          <a
            href={`mailto:${dpoEmail}`}
            className="mt-3 inline-flex items-center gap-2 font-headline text-title-lg text-dark-primary hover:underline"
          >
            {dpoEmail}
          </a>
          <p className="mt-2 font-body text-body-sm text-dark-on-surface-variant">
            Valor carregado da configuração{" "}
            <code className="font-mono text-[12px]">dpo_email</code>. Acompanhe os pedidos em{" "}
            <Link href="/admin/lgpd" className="text-dark-primary hover:underline">
              Solicitações LGPD
            </Link>
            .
          </p>
        </Panel>
      </div>

      <Panel title="Áreas de administração" description="Atalhos para as telas operacionais do SuperAdmin">
        {settings.error && !settings.data && (
          <EmptyState
            className="mb-gutter-md border-0 bg-transparent py-4"
            title="Não foi possível carregar os e-mails das configurações"
            description="Os contatos padrão foram exibidos. Verifique a conexão com a API."
          />
        )}
        <ul className="grid gap-gutter-md md:grid-cols-2 xl:grid-cols-3">
          {RESOURCE_LINKS.map((resource) => (
            <li key={resource.href}>
              <Link
                href={resource.href}
                className="flex h-full flex-col gap-1.5 rounded-lg border border-dark-outline-variant bg-dark-surface-container p-4 transition-colors hover:border-dark-primary focus-visible:ring-2 focus-visible:ring-dark-primary/60"
              >
                <span className="font-label text-label-md text-dark-on-surface">
                  {resource.title}
                </span>
                <span className="font-body text-body-sm text-dark-on-surface-variant">
                  {resource.description}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Boas práticas operacionais">
        <ul className="flex list-inside list-disc flex-col gap-2 font-body text-body-md text-dark-on-surface-variant">
          <li>
            Ações sensíveis como suspender empresas, remover vagas e alterar planos geram registro
            imutável na auditoria — sempre informe o motivo quando solicitado.
          </li>
          <li>
            Solicitações LGPD têm prazo legal de 15 dias; acompanhe os prazos na fila e priorize
            itens marcados como atrasados.
          </li>
          <li>
            Antes de alterar preços de planos, lembre-se: novos valores valem para novas
            assinaturas e renovações, preservando o valor legado dos clientes atuais.
          </li>
          <li>
            Em caso de degradação, consulte a tela de Saúde técnica e verifique os checks de API,
            banco, cache e workers antes de escalar o incidente.
          </li>
        </ul>
        <div className="mt-4">
          <Link href="/admin/saude" className={buttonClasses("secondary")}>
            Abrir saúde técnica
          </Link>
        </div>
      </Panel>
    </div>
  );
}
