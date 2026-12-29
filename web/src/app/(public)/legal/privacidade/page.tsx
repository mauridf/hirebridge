import type { Metadata } from "next";
import Link from "next/link";
import { Mail, ShieldCheck } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description:
    "Política de Privacidade do HireBridge em conformidade com a LGPD (Lei nº 13.709/2018): dados coletados, uso de IA, cookies, compartilhamento, retenção e direitos do titular.",
};

interface LegalSection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

const SECTIONS: LegalSection[] = [
  {
    id: "dados-coletados",
    title: "1. Quais dados coletamos e por quê",
    paragraphs: [
      "Coletamos apenas os dados necessários para conectar você a processos seletivos: nome, e-mail, telefone, histórico profissional, formação e currículos enviados. Nunca vendemos seus dados a terceiros.",
      "Também tratamos dados de uso da plataforma (páginas acessadas, vagas visualizadas e candidaturas) para segurança, melhoria do produto e recomendações de vagas.",
    ],
    bullets: [
      "Candidatos: dados de identificação e contato, experiências, formação, competências, idiomas, certificações, currículos e candidaturas.",
      "Empresas: dados da empresa, responsáveis, vagas publicadas, processos seletivos e informações de faturamento.",
      "Base legal: execução de contrato (Art. 7º, V), consentimento (Art. 7º, I) e legítimo interesse (Art. 7º, IX), sempre com finalidade específica e transparente.",
    ],
  },
  {
    id: "ia",
    title: "2. Transparência no uso de Inteligência Artificial",
    paragraphs: [
      "Quando você utiliza a análise ATS ou visualiza sua compatibilidade com uma vaga, exibimos os critérios exatos considerados. Decisões de contratação são sempre tomadas por pessoas recrutadoras, nunca de forma totalmente automatizada.",
      "A IA do HireBridge é assistiva: ela sugere textos, calcula o score ATS e explica a compatibilidade entre currículo e vaga. Você pode revisar e editar todo conteúdo gerado antes de utilizá-lo.",
    ],
  },
  {
    id: "cookies",
    title: "3. Cookies e tecnologias similares",
    paragraphs: [
      "Utilizamos cookies essenciais para autenticação e segurança (incluindo o token de renovação de sessão em cookie httpOnly) e armazenamento local para preferências de tema. Não utilizamos cookies de publicidade de terceiros.",
    ],
  },
  {
    id: "compartilhamento",
    title: "4. Com quem compartilhamos dados",
    paragraphs: [
      "Não vendemos dados pessoais. Compartilhamos apenas o necessário para operar o HireBridge:",
    ],
    bullets: [
      "Empresas contratantes: recebem os dados do seu currículo e candidatura quando você se candidata a uma vaga ou quando você autoriza seu perfil público (opt-in).",
      "Operadores de infraestrutura, pagamentos (Asaas) e envio de e-mails: atuam sob contrato e apenas conforme nossas instruções.",
      "Autoridades públicas: quando houver obrigação legal ou ordem judicial.",
    ],
  },
  {
    id: "retencao",
    title: "5. Retenção e segurança dos dados",
    paragraphs: [
      "Mantemos os dados enquanto sua conta estiver ativa ou pelo prazo legal aplicável. Dados de candidaturas são retidos pelo período necessário à gestão do processo seletivo e para defesa em eventuais disputas.",
      "Aplicamos criptografia em trânsito, controle de acesso por papéis (RBAC), isolamento multiempresa e registro de auditoria. Você pode solicitar a exclusão definitiva da conta a qualquer momento.",
    ],
  },
  {
    id: "direitos",
    title: "6. Seus direitos como titular (Art. 18 da LGPD)",
    bullets: [
      "Confirmar a existência e acessar todos os seus dados em formato legível (JSON/PDF).",
      "Corrigir dados incompletos ou desatualizados diretamente no seu perfil.",
      "Solicitar anonimização ou exclusão definitiva da conta, atendida em até 15 dias úteis.",
      "Revogar o consentimento e solicitar a portabilidade dos dados a qualquer momento.",
    ],
  },
];

export default function PrivacidadePage() {
  return (
    <PublicLayout>
      <div className="bg-light-surface-container-low py-gutter-xl">
        <div className="mx-auto flex max-w-4xl flex-col gap-gutter-lg px-gutter-lg">
          <header className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
            <span className="inline-flex w-fit items-center gap-2 font-label text-label-sm uppercase tracking-wide text-bridge-700">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Conformidade LGPD · Lei nº 13.709/2018
            </span>
            <h1 className="font-headline text-headline-lg text-navy-900">
              Política de Privacidade
            </h1>
            <p className="font-body text-body-md tabular-nums text-light-on-surface-variant">
              Última atualização: 11/12/2026 · Versão 2.1
            </p>
          </header>

          <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
            <nav
              aria-label="Índice da Política de Privacidade"
              className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg lg:sticky lg:top-24 lg:col-span-4"
            >
              <h2 className="font-title text-title-md text-navy-900">Nesta página</h2>
              <ol className="flex flex-col gap-2 font-body text-body-sm">
                {SECTIONS.map((section, index) => (
                  <li key={section.id} className="flex gap-2">
                    <span className="w-4 shrink-0 tabular-nums text-light-on-surface-variant">
                      {index + 1}.
                    </span>
                    <a
                      href={`#${section.id}`}
                      className="rounded text-light-on-surface-variant underline-offset-2 hover:text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                    >
                      {section.title.replace(/^\d+\.\s*/, "")}
                    </a>
                  </li>
                ))}
                <li className="flex gap-2">
                  <span className="w-4 shrink-0 tabular-nums text-light-on-surface-variant">
                    {SECTIONS.length + 1}.
                  </span>
                  <a
                    href="#encarregado"
                    className="rounded text-light-on-surface-variant underline-offset-2 hover:text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                  >
                    Encarregado de Dados (DPO)
                  </a>
                </li>
              </ol>
              <div className="mt-1 flex flex-col gap-1 border-t border-light-outline-variant pt-3 font-body text-body-sm text-light-on-surface-variant">
                <span>Leia também</span>
                <Link
                  href="/legal/termos"
                  className="inline-flex min-h-6 w-fit items-center rounded font-label text-label-md text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  Termos de Uso
                </Link>
                <Link
                  href="/ajuda"
                  className="inline-flex min-h-6 w-fit items-center rounded font-label text-label-md text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  Central de Ajuda
                </Link>
              </div>
            </nav>

            <article className="flex flex-col gap-6 rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl lg:col-span-8">
              {SECTIONS.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  aria-labelledby={`${section.id}-titulo`}
                  className="flex scroll-mt-24 flex-col gap-2"
                >
                  <h2
                    id={`${section.id}-titulo`}
                    className="font-headline text-headline-sm text-navy-900"
                  >
                    {section.title}
                  </h2>
                  {section.paragraphs?.map((paragraph) => (
                    <p
                      key={paragraph}
                      className="max-w-prose font-body text-body-md text-light-on-surface"
                    >
                      {paragraph}
                    </p>
                  ))}
                  {section.bullets && (
                    <ul className="flex max-w-prose list-disc flex-col gap-1.5 pl-5 font-body text-body-md text-light-on-surface marker:text-bridge-700">
                      {section.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}

              <section
                id="encarregado"
                aria-labelledby="encarregado-titulo"
                className="flex scroll-mt-24 flex-wrap items-center justify-between gap-4 rounded border border-light-outline-variant bg-light-surface-container-low p-4"
              >
                <div className="flex flex-col gap-1">
                  <h2
                    id="encarregado-titulo"
                    className="font-label text-label-md text-navy-900"
                  >
                    Encarregado de Dados (DPO)
                  </h2>
                  <a
                    href="mailto:dpo@hirebridge.com.br"
                    className="inline-flex w-fit items-center gap-2 rounded font-mono text-mono-md text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    dpo@hirebridge.com.br
                  </a>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Sunkanmi Solutions Ltda · São Paulo, SP
                  </span>
                </div>
                <Link
                  href="/app/privacidade"
                  className={cn(buttonVariants({ size: "lg" }), "h-10 px-4")}
                >
                  Gerenciar meus dados
                </Link>
              </section>

              <p className="font-body text-body-sm text-light-on-surface-variant">
                Dúvidas sobre esta política? Fale com o Encarregado de Dados pelo e-mail{" "}
                <a
                  href="mailto:dpo@hirebridge.com.br"
                  className="rounded font-label text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  dpo@hirebridge.com.br
                </a>{" "}
                ou acesse nossa página de{" "}
                <Link
                  href="/contato"
                  className="rounded font-label text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  Contato
                </Link>
                .
              </p>
            </article>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
