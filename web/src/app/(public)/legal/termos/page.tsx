import type { Metadata } from "next";
import Link from "next/link";
import { FileText, Mail } from "lucide-react";
import { PublicLayout } from "@/components/layout/public-layout";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Termos de Uso",
  description:
    "Termos de Uso do HireBridge (Sunkanmi Solutions): objeto e uso permitido, cadastro, regras para publicação de vagas, assinaturas, cancelamento e foro.",
};

interface LegalSection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

const SECTIONS: LegalSection[] = [
  {
    id: "objeto",
    title: "1. Objeto e uso permitido",
    paragraphs: [
      "O HireBridge é uma plataforma de atração e seleção de talentos. Candidatos utilizam gratuitamente para criar currículos compatíveis com ATS e se candidatar a vagas; empresas contratam planos para publicar vagas e conduzir processos seletivos.",
    ],
  },
  {
    id: "cadastro",
    title: "2. Cadastro e segurança da conta",
    paragraphs: [
      "Você é responsável pela veracidade das informações fornecidas e pela guarda das suas credenciais de acesso. É proibido compartilhar o acesso ou criar contas com dados de terceiros sem autorização.",
      "Podemos suspender ou encerrar contas que violem estes termos ou a legislação vigente, mediante aviso quando possível.",
    ],
  },
  {
    id: "vagas",
    title: "3. Regras para publicação de vagas",
    paragraphs: [
      "É estritamente proibido publicar vagas com critérios discriminatórios (Lei nº 9.029/95), exigir pagamento de taxas de inscrição ou coletar dados fora da plataforma por links suspeitos. Vagas denunciadas passam por moderação e podem ser pausadas.",
    ],
    bullets: [
      "As vagas devem descrever atividades, requisitos e faixa salarial de forma clara e verdadeira.",
      "Vagas afirmativas ou exclusivas para pessoas com deficiência (PcD) devem indicar essa condição.",
      "O descumprimento pode resultar na remoção da vaga e no bloqueio da conta da empresa.",
    ],
  },
  {
    id: "conteudo",
    title: "4. Conteúdo e propriedade intelectual",
    paragraphs: [
      "O conteúdo que você publica (vagas, textos, marcas e logotipos) permanece seu, com licença limitada ao HireBridge para exibição e divulgação na plataforma. A marca, o código e os materiais do HireBridge pertencem à Sunkanmi Solutions.",
    ],
  },
  {
    id: "assinaturas",
    title: "5. Assinaturas, cancelamento e foro",
    paragraphs: [
      "Planos empresariais são cobrados mensalmente via Asaas (PIX, boleto ou cartão) e podem ser cancelados a qualquer momento sem fidelidade. Fica eleito o foro da Comarca de São Paulo, SP para dirimir eventuais controvérsias.",
      "Upgrades são aplicados imediatamente com cobrança proporcional via Asaas, e cancelamentos não possuem multa contratual. A NFS-e é emitida automaticamente após a confirmação do pagamento.",
    ],
  },
  {
    id: "privacidade",
    title: "6. Privacidade e dados pessoais",
    paragraphs: [
      "O tratamento de dados pessoais é regido pela nossa Política de Privacidade e pela Lei Geral de Proteção de Dados (LGPD). Candidatos podem exportar seus dados ou solicitar a exclusão da conta no painel Privacidade.",
    ],
  },
  {
    id: "alteracoes",
    title: "7. Alterações destes termos",
    paragraphs: [
      "Podemos atualizar estes termos para refletir mudanças no produto ou na legislação. Alterações relevantes serão comunicadas por e-mail ou no painel com antecedência razoável. A versão vigente e a data de atualização ficam sempre nesta página.",
    ],
  },
  {
    id: "contato-termos",
    title: "8. Contato e suporte",
    paragraphs: [
      "Dúvidas sobre estes termos podem ser enviadas para suporte@hirebridge.com.br ou pelo formulário de contato. Nosso time responde em até 1 dia útil em horário comercial.",
    ],
  },
];

export default function TermosPage() {
  return (
    <PublicLayout>
      <div className="bg-light-surface-container-low py-gutter-xl">
        <div className="mx-auto flex max-w-4xl flex-col gap-gutter-lg px-gutter-lg">
          <header className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
            <span className="inline-flex w-fit items-center gap-2 font-label text-label-sm uppercase tracking-wide text-bridge-700">
              <FileText className="h-4 w-4" aria-hidden="true" />
              Condições Gerais · Sunkanmi Solutions
            </span>
            <h1 className="font-headline text-headline-lg text-navy-900">Termos de Uso</h1>
            <p className="font-body text-body-md tabular-nums text-light-on-surface-variant">
              Vigência a partir de 11/12/2026 · Versão 2.0
            </p>
          </header>

          <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
            <nav
              aria-label="Índice dos Termos de Uso"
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
              </ol>
              <div className="mt-1 flex flex-col gap-1 border-t border-light-outline-variant pt-3 font-body text-body-sm text-light-on-surface-variant">
                <span>Leia também</span>
                <Link
                  href="/legal/privacidade"
                  className="inline-flex min-h-6 w-fit items-center rounded font-label text-label-md text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  Política de Privacidade
                </Link>
                <Link
                  href="/planos"
                  className="inline-flex min-h-6 w-fit items-center rounded font-label text-label-md text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  Planos e Preços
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
                aria-labelledby="contato-juridico-titulo"
                className="flex flex-wrap items-center justify-between gap-4 rounded border border-light-outline-variant bg-light-surface-container-low p-4"
              >
                <div className="flex flex-col gap-1">
                  <h2
                    id="contato-juridico-titulo"
                    className="font-label text-label-md text-navy-900"
                  >
                    Dúvidas sobre os Termos de Uso?
                  </h2>
                  <a
                    href="mailto:suporte@hirebridge.com.br"
                    className="inline-flex w-fit items-center gap-2 rounded font-mono text-mono-md text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    suporte@hirebridge.com.br
                  </a>
                </div>
                <Link href="/contato" className={cn(buttonVariants({ size: "lg" }), "h-10 px-4")}>
                  Falar com o suporte
                </Link>
              </section>

              <p className="font-body text-body-sm text-light-on-surface-variant">
                Este documento deve ser lido em conjunto com a{" "}
                <Link
                  href="/legal/privacidade"
                  className="rounded font-label text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  Política de Privacidade
                </Link>{" "}
                e com a{" "}
                <Link
                  href="/ajuda"
                  className="rounded font-label text-bridge-700 underline underline-offset-2 hover:text-bridge-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  Central de Ajuda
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
