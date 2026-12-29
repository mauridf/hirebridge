"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  FileText,
  ReceiptText,
  Search,
  ShieldCheck,
  UserSearch,
  X,
  type LucideIcon,
} from "lucide-react";

type FaqCategoryId = "candidatos" | "empresas" | "planos" | "lgpd";

interface FaqCategory {
  id: FaqCategoryId;
  label: string;
  description: string;
  anchor: string;
  icon: LucideIcon;
}

interface FaqItem {
  id: string;
  category: FaqCategoryId;
  question: string;
  answer: string;
}

const CATEGORIES: FaqCategory[] = [
  {
    id: "candidatos",
    label: "Para Candidatos",
    description: "Currículos, análise ATS, candidaturas e entrevistas.",
    anchor: "faq-candidatos",
    icon: UserSearch,
  },
  {
    id: "empresas",
    label: "Para Empresas",
    description: "Publicação de vagas, pipeline, scorecards e equipe.",
    anchor: "faq-empresas",
    icon: Briefcase,
  },
  {
    id: "planos",
    label: "Planos e Faturamento",
    description: "PIX, boleto, cartão via Asaas e emissão de NFS-e.",
    anchor: "faq-planos",
    icon: ReceiptText,
  },
  {
    id: "lgpd",
    label: "Privacidade e LGPD",
    description: "Portabilidade, exclusão de conta e retenção de dados.",
    anchor: "faq-lgpd",
    icon: ShieldCheck,
  },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "candidatos-gratuito",
    category: "candidatos",
    question: "O HireBridge é gratuito para candidatos?",
    answer:
      "Sim. Candidatos podem criar perfil, gerar currículos em PDF compatíveis com ATS, acompanhar candidaturas e receber propostas sem qualquer custo.",
  },
  {
    id: "candidatos-score-ats",
    category: "candidatos",
    question: "Como funciona o Score ATS do meu currículo?",
    answer:
      "O score ATS analisa a estrutura, as palavras-chave e as seções do seu currículo em relação às boas práticas de leitura por sistemas de triagem. O relatório mostra exatamente o que ajustar, sem inventar experiências ou informações.",
  },
  {
    id: "candidatos-match-ia",
    category: "candidatos",
    question: "Como funciona o Score de Match por IA?",
    answer:
      "Nossa IA compara requisitos obrigatórios, competências técnicas e experiência da vaga com o currículo enviado, explicando os pontos fortes e as lacunas de forma transparente, sem decisões automatizadas eliminatórias.",
  },
  {
    id: "candidatos-candidatar",
    category: "candidatos",
    question: "Como me candidato a uma vaga?",
    answer:
      "Encontre uma oportunidade na página de Vagas, abra os detalhes da vaga e clique em Candidatar-se. Se você ainda não tiver conta, o cadastro de candidato leva menos de dois minutos e você volta direto para a vaga.",
  },
  {
    id: "candidatos-acompanhar",
    category: "candidatos",
    question: "Como acompanho minhas candidaturas e propostas?",
    answer:
      "No painel do candidato, a área de Candidaturas mostra cada etapa do processo seletivo. As propostas recebidas ficam em Propostas, com detalhes de salário, benefícios, prazo de aceite e histórico.",
  },
  {
    id: "candidatos-curriculo",
    category: "candidatos",
    question: "Posso exportar meu currículo em PDF?",
    answer:
      "Sim. Você pode criar ou importar seu currículo, acompanhar a análise ATS e exportar uma versão em uma coluna, compatível com sistemas de triagem, em PDF e DOCX.",
  },
  {
    id: "empresas-publicar",
    category: "empresas",
    question: "Como publico minha primeira vaga?",
    answer:
      "Crie a conta da empresa, complete o perfil (razão social, cidade e dados de contato), publique sua landing page de carreiras e cadastre a vaga com descrição, requisitos, benefícios e faixa salarial. A vaga entra no ar após a revisão de moderação.",
  },
  {
    id: "empresas-pipeline",
    category: "empresas",
    question: "O que está incluído no pipeline de candidaturas?",
    answer:
      "O pipeline organiza cada candidato em etapas de um quadro Kanban — da triagem à proposta —, com score de compatibilidade explicável, agendamento de entrevistas, scorecards e histórico completo de atividades.",
  },
  {
    id: "empresas-scorecards",
    category: "empresas",
    question: "Como funcionam os scorecards e as entrevistas?",
    answer:
      "Antes de cada entrevista, o time registra os critérios que serão avaliados e, depois, atribui notas por competência com comentários. O histórico fica anexado ao processo da vaga e apoia uma decisão mais justa e rastreável.",
  },
  {
    id: "empresas-equipe",
    category: "empresas",
    question: "Posso ter mais de uma pessoa na equipe?",
    answer:
      "Sim. Você convida pessoas por e-mail e define papéis e permissões (RBAC) para cada membro. A quantidade de usuários incluídos depende do plano contratado.",
  },
  {
    id: "planos-pagamento",
    category: "planos",
    question: "Quais formas de pagamento são aceitas?",
    answer:
      "Aceitamos PIX, boleto bancário e cartão de crédito, processados com segurança via Asaas. A NFS-e é emitida automaticamente após a confirmação do pagamento.",
  },
  {
    id: "planos-teste",
    category: "planos",
    question: "Como funciona o teste de 14 dias do Growth?",
    answer:
      "Você cria a conta da empresa, escolhe o plano Growth e utiliza todos os recursos por 14 dias sem informar cartão de crédito. Ao final do período, decide se continua no Growth ou retorna para o plano Free.",
  },
  {
    id: "planos-cancelar",
    category: "planos",
    question: "Posso cancelar ou trocar o plano da minha empresa a qualquer momento?",
    answer:
      "Sim. Upgrades são aplicados imediatamente com cobrança proporcional via Asaas, e cancelamentos não possuem multa contratual.",
  },
  {
    id: "lgpd-exclusao",
    category: "lgpd",
    question: "Como solicito a exclusão ou exportação dos meus dados (LGPD)?",
    answer:
      "No painel do candidato, acesse a aba Privacidade para baixar um arquivo JSON com todos os seus dados ou solicitar a anonimização e exclusão definitiva da conta.",
  },
  {
    id: "lgpd-contato",
    category: "lgpd",
    question: "Meus dados de contato ficam visíveis para empresas?",
    answer:
      "Não por padrão. Seus dados de contato só são exibidos quando você se candidata a uma vaga ou autoriza explicitamente seu perfil público (opt-in). Você pode revogar essa autorização a qualquer momento nas configurações de privacidade.",
  },
  {
    id: "lgpd-dpo",
    category: "lgpd",
    question: "Quem é o encarregado de dados (DPO) do HireBridge?",
    answer:
      "O Encarregado de Dados pode ser acionado pelo e-mail dpo@hirebridge.com.br para dúvidas e solicitações relacionadas à LGPD. Respondemos em até 15 dias, conforme a legislação.",
  },
];

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function categoryLabel(id: FaqCategoryId): string {
  return CATEGORIES.find((category) => category.id === id)?.label ?? "";
}

export function AjudaClient() {
  const [query, setQuery] = React.useState("");
  const [activeCategory, setActiveCategory] = React.useState<"all" | FaqCategoryId>("all");
  const faqListRef = React.useRef<HTMLDivElement>(null);

  const normalizedQuery = normalizeText(query);
  const queryActive = normalizedQuery.length > 0;

  const filteredItems = React.useMemo(() => {
    return FAQ_ITEMS.filter((item) => {
      const matchesCategory = activeCategory === "all" || item.category === activeCategory;
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;
      const haystack = normalizeText(
        `${item.question} ${item.answer} ${categoryLabel(item.category)}`
      );
      return haystack.includes(normalizedQuery);
    });
  }, [activeCategory, normalizedQuery]);

  const grouped = CATEGORIES.map((category) => ({
    category,
    items: filteredItems.filter((item) => item.category === category.id),
  })).filter((group) => group.items.length > 0);

  const firstItemId = filteredItems[0]?.id;

  const handleSearchChange = (value: string) => {
    setQuery(value);
    if (value.trim()) setActiveCategory("all");
  };

  const handleCategoryCard = (category: FaqCategoryId) => {
    setActiveCategory(category);
    setQuery("");
    faqListRef.current?.scrollIntoView({ block: "start" });
  };

  const clearFilters = () => {
    setQuery("");
    setActiveCategory("all");
  };

  return (
    <>
      {/* Hero da Central de Ajuda */}
      <section className="border-b border-light-outline-variant bg-light-surface-container-low py-gutter-xl">
        <div className="mx-auto flex max-w-300 flex-col gap-4 px-gutter-lg">
          <h1 className="text-balance font-display text-display-md text-navy-900">
            Como podemos ajudar?
          </h1>
          <p className="max-w-2xl font-body text-body-lg text-light-on-surface-variant">
            Tire dúvidas sobre criação de currículos com IA, processos seletivos, cobrança
            via Asaas e privacidade pela LGPD.
          </p>
          <form
            role="search"
            aria-label="Buscar na central de ajuda"
            onSubmit={(event) => event.preventDefault()}
            className="mt-1 flex w-full max-w-xl flex-col items-stretch gap-2 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => handleSearchChange(event.target.value)}
                aria-label="Buscar na central de ajuda"
                placeholder="Busque por 'score ATS', 'nota fiscal', 'LGPD'..."
                className="h-12 w-full rounded border border-light-outline bg-light-surface py-3 pl-10 pr-10 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-bridge-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-light-on-surface-variant transition-colors hover:bg-light-surface-container hover:text-light-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="inline-flex h-12 shrink-0 items-center justify-center rounded bg-navy-900 px-5 font-label text-label-lg text-dark-on-surface transition-colors hover:bg-navy-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
            >
              Buscar
            </button>
          </form>
        </div>
      </section>

      {/* Categorias + FAQ */}
      <section className="bg-light-surface py-section">
        <div className="mx-auto flex max-w-300 flex-col gap-gutter-xl px-gutter-lg">
          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((category) => {
              const Icon = category.icon;
              const selected = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleCategoryCard(category.id)}
                  className={
                    "flex flex-col items-start gap-2 rounded-md border bg-light-surface p-6 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500 " +
                    (selected
                      ? "border-bridge-500 shadow-sm"
                      : "border-light-outline-variant hover:border-bridge-500")
                  }
                >
                  <Icon className="h-6 w-6 text-bridge-700" aria-hidden="true" />
                  <span className="font-title text-title-md text-navy-900">
                    {category.label}
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {category.description}
                  </span>
                </button>
              );
            })}
          </div>

          <div ref={faqListRef} className="flex scroll-mt-24 flex-col gap-gutter-md">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="font-headline text-headline-md text-navy-900">
                Perguntas frequentes
              </h2>
              <p
                role="status"
                aria-live="polite"
                className="font-body text-body-sm text-light-on-surface-variant"
              >
                {filteredItems.length === FAQ_ITEMS.length
                  ? `${FAQ_ITEMS.length} perguntas respondidas`
                  : `${filteredItems.length} de ${FAQ_ITEMS.length} perguntas`}
                {queryActive ? ` para “${query.trim()}”` : ""}
              </p>
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar perguntas por categoria">
              <button
                type="button"
                aria-pressed={activeCategory === "all"}
                onClick={() => setActiveCategory("all")}
                className={
                  "inline-flex h-9 items-center rounded-full px-4 font-label text-label-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500 " +
                  (activeCategory === "all"
                    ? "bg-navy-900 text-dark-on-surface"
                    : "border border-light-outline-variant bg-light-surface text-light-on-surface hover:border-bridge-500")
                }
              >
                Todas
              </button>
              {CATEGORIES.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={activeCategory === category.id}
                  onClick={() => setActiveCategory(category.id)}
                  className={
                    "inline-flex h-9 items-center rounded-full px-4 font-label text-label-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500 " +
                    (activeCategory === category.id
                      ? "bg-navy-900 text-dark-on-surface"
                      : "border border-light-outline-variant bg-light-surface text-light-on-surface hover:border-bridge-500")
                  }
                >
                  {category.label}
                </button>
              ))}
            </div>

            {filteredItems.length === 0 ? (
              <div className="flex flex-col items-start gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-low p-6">
                <h3 className="font-headline text-headline-sm text-navy-900">
                  Nenhuma pergunta encontrada
                </h3>
                <p className="max-w-prose font-body text-body-md text-light-on-surface-variant">
                  Não encontramos respostas para{" "}
                  <strong className="text-light-on-surface">“{query.trim()}”</strong>
                  {activeCategory !== "all" ? ` em ${categoryLabel(activeCategory)}` : ""}.
                  Tente usar outras palavras-chave ou fale com nosso time.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex h-10 items-center rounded-lg border border-light-outline bg-light-surface px-4 font-label text-label-md text-light-on-surface transition-colors hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                  >
                    Limpar busca
                  </button>
                  <Link
                    href="/contato"
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-bridge-700 px-4 font-label text-label-md text-white transition-colors hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
                  >
                    Falar com o suporte
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-lg">
                {grouped.map(({ category, items }) => (
                  <section
                    key={category.id}
                    id={category.anchor}
                    aria-labelledby={`${category.anchor}-titulo`}
                    className="flex scroll-mt-24 flex-col gap-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <h3
                        id={`${category.anchor}-titulo`}
                        className="font-headline text-headline-sm text-navy-900"
                      >
                        {category.label}
                      </h3>
                      <span className="rounded-full bg-light-surface-container px-2 py-0.5 font-label text-label-sm tabular-nums text-light-on-surface-variant">
                        {items.length}
                      </span>
                    </div>
                    <div className="flex flex-col gap-3">
                      {items.map((item) => (
                        <details
                          key={item.id}
                          open={queryActive || item.id === firstItemId ? true : undefined}
                          className="group rounded-md border border-light-outline-variant bg-light-surface p-5 open:shadow-sm"
                        >
                          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded font-title text-title-md text-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500 [&::-webkit-details-marker]:hidden">
                            <span>{item.question}</span>
                            <span
                              aria-hidden="true"
                              className="shrink-0 font-body text-title-lg leading-none text-bridge-700 transition-transform group-open:rotate-45"
                            >
                              +
                            </span>
                          </summary>
                          <p className="mt-2.5 max-w-prose font-body text-body-md text-light-on-surface-variant">
                            {item.answer}
                          </p>
                        </details>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>

          {/* CTA Contato + links úteis */}
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-light-outline-variant bg-light-surface-container-low p-6">
              <div className="flex max-w-xl flex-col gap-1">
                <h2 className="font-headline text-headline-sm text-navy-900">
                  Não encontrou o que procurava?
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Nosso time de suporte responde em até 1 dia útil em horário comercial.
                </p>
              </div>
              <Link
                href="/contato"
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-bridge-700 px-5 font-label text-label-lg text-white transition-colors hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
              >
                Falar com o suporte
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-gutter-lg gap-y-2 font-body text-body-sm text-light-on-surface-variant">
              <span>Leia também:</span>
              <Link
                href="/legal/termos"
                className="inline-flex items-center gap-1.5 rounded font-label text-label-md text-bridge-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                Termos de uso
              </Link>
              <Link
                href="/legal/privacidade"
                className="inline-flex items-center gap-1.5 rounded font-label text-label-md text-bridge-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Política de Privacidade
              </Link>
              <Link
                href="/planos"
                className="inline-flex items-center gap-1.5 rounded font-label text-label-md text-bridge-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500"
              >
                <ReceiptText className="h-4 w-4" aria-hidden="true" />
                Planos e preços
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
