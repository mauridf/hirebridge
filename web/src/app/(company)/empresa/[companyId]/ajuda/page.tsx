"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { BookOpen, ChevronDown, Mail, MessageCircle } from "lucide-react";
import { CompanyLayout } from "@/components/company/company-layout";

interface FaqItem {
  question: string;
  answer: React.ReactNode;
}

interface FaqGroup {
  id: string;
  title: string;
  items: FaqItem[];
}

export default function AjudaPage() {
  const params = useParams<{ companyId: string }>();
  const base = `/empresa/${params.companyId}`;

  const groups: FaqGroup[] = [
    {
      id: "vagas",
      title: "Vagas",
      items: [
        {
          question: "Como criar e publicar uma vaga?",
          answer: (
            <>
              Acesse <strong>Vagas → Nova vaga</strong>, preencha os dados em etapas (dados, modelo de trabalho, conteúdo e
              contato) e salve. A vaga é criada como rascunho; no preview você pode revisar e clicar em{" "}
              <strong>Publicar vaga</strong> para exibi-la na landing page e no portal público.
            </>
          ),
        },
        {
          question: "Qual a diferença entre pausar e encerrar uma vaga?",
          answer: (
            <>
              Uma vaga <strong>pausada</strong> deixa de receber novas candidaturas mas mantém o pipeline e o histórico.
              Uma vaga <strong>encerrada</strong> é finalizada definitivamente. Você pode retomar uma vaga pausada a
              qualquer momento.
            </>
          ),
        },
        {
          question: "Como editar os dados de uma vaga já publicada?",
          answer: (
            <>
              No pipeline da vaga, clique em <strong>Editar vaga</strong> (ou acesse o atalho na página de vagas) para
              alterar título, descrição, requisitos, faixa salarial e dados de contato. As alterações ficam visíveis
              imediatamente na página pública.
            </>
          ),
        },
      ],
    },
    {
      id: "pipeline",
      title: "Pipeline e candidaturas",
      items: [
        {
          question: "Como movo um candidato de etapa?",
          answer: (
            <>
              No <strong>Pipeline</strong> da vaga, use o seletor “Mover para...” no cartão do candidato ou abra o perfil
              da candidatura e clique em <strong>Avançar</strong>. O SLA de cada etapa é recalculado automaticamente e
              os atrasos aparecem em destaque.
            </>
          ),
        },
        {
          question: "Onde vejo os detalhes e o match de um candidato?",
          answer: (
            <>
              Clique no nome do candidato em qualquer coluna do pipeline ou no<strong> perfil da candidatura</strong>{" "}
              (Candidatos → Ver perfil). Lá ficam a análise de compatibilidade, a linha do tempo, as notas internas e o
              agendamento de entrevistas.
            </>
          ),
        },
        {
          question: "Como configuro etapas e perguntas de triagem?",
          answer: (
            <>
              Em <strong>Vagas → [vaga] → Configurações</strong> você define as etapas do pipeline, o SLA de cada uma e as
              perguntas de triagem (com opção de pergunta eliminatória).
            </>
          ),
        },
      ],
    },
    {
      id: "entrevistas",
      title: "Entrevistas e propostas",
      items: [
        {
          question: "Como agendar uma entrevista?",
          answer: (
            <>
              Abra o <strong>perfil da candidatura</strong> e clique em <strong>Agendar entrevista</strong>. Informe
              título, tipo, data/hora, duração, modalidade (videochamada, telefone ou presencial), link ou local e, se
              quiser, os entrevistadores. O candidato é notificado automaticamente.
            </>
          ),
        },
        {
          question: "Como criar e enviar uma proposta?",
          answer: (
            <>
              Acesse <strong>Propostas → Nova proposta</strong>, selecione a candidatura, defina cargo, salário, regime,
              benefícios e prazo de validade. Depois de criada, envie a proposta ao candidato e acompanhe o status em
              Propostas.
            </>
          ),
        },
      ],
    },
    {
      id: "landing",
      title: "Landing page e domínio",
      items: [
        {
          question: "Como publicar minha página de carreiras?",
          answer: (
            <>
              Em <strong>Landing page → Editar landing page</strong> você edita título, texto sobre a empresa, cultura,
              benefícios, SEO e blocos como banco de talentos e mapa. Ao publicar, a página fica disponível em{" "}
              <code className="font-mono text-mono-md">/empresas/&#123;slug&#125;</code>.
            </>
          ),
        },
        {
          question: "Posso usar um domínio próprio?",
          answer: (
            <>
              Sim. Em <strong>Landing page → Domínio próprio</strong> informe o subdomínio desejado (ex.:
              carreiras.suaempresa.com.br) e configure o registro CNAME no seu provedor de DNS conforme as instruções da
              tela.
            </>
          ),
        },
      ],
    },
    {
      id: "equipe",
      title: "Equipe e permissões",
      items: [
        {
          question: "Quais são os papéis disponíveis?",
          answer: (
            <>
              <strong>Owner</strong> tem acesso total, equipe e assinatura; <strong>Admin</strong> gerencia vagas,
              pipeline, landing e equipe; <strong>Recruiter</strong> publica vagas, faz triagem e envia propostas;{" "}
              <strong>Viewer</strong> tem acesso somente leitura. Os convites expiram em 7 dias e podem ser reenviados.
            </>
          ),
        },
        {
          question: "Como convidar alguém para o time?",
          answer: (
            <>
              Em <strong>Equipe</strong>, clique em <strong>Novo convite</strong>, informe e-mail e papel. O histórico de
              convites (pendentes e expirados) fica em <strong>Equipe → Convites</strong>.
            </>
          ),
        },
      ],
    },
    {
      id: "plano",
      title: "Plano, uso e faturamento",
      items: [
        {
          question: "Onde vejo o consumo do meu plano?",
          answer: (
            <>
              Em <strong>Plano</strong> você acompanha vagas ativas, assentos e créditos de IA usados versus os limites do
              plano, além do histórico de faturas. Para mudar de plano, use <strong>Trocar plano</strong>.
            </>
          ),
        },
        {
          question: "Como atualizar meus dados fiscais para NF-e?",
          answer: (
            <>
              Em <strong>Plano → Faturamento e NF-e</strong> preencha razão social, CNPJ, e-mail do financeiro e
              inscrição municipal. As notas fiscais ficam disponíveis na mesma tela.
            </>
          ),
        },
        {
          question: "Para que servem os créditos de IA?",
          answer: (
            <>
              Os créditos são consumidos pelas ferramentas de IA em <strong>IA</strong> (geração de descrição de vaga,
              perguntas de triagem, kit de entrevista, resumos de candidatos e análise de currículos). Cada geração exibe
              o consumo e o saldo disponível.
            </>
          ),
        },
      ],
    },
  ];

  return (
    <CompanyLayout title="Ajuda e suporte">
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-gutter-lg">
        <section className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-gutter-xl">
          <h2 className="font-headline text-headline-md text-navy-900">Central de ajuda</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Respostas rápidas sobre o uso da HireBridge no dia a dia do seu time de recrutamento.
          </p>
        </section>

        <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
          <div className="flex flex-col gap-gutter-lg lg:col-span-8">
            {groups.map((group) => (
              <section
                key={group.id}
                className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface"
              >
                <header className="flex items-center gap-2 border-b border-light-outline-variant bg-light-surface-container-low px-gutter-lg py-3">
                  <BookOpen className="h-4 w-4 text-bridge-700" aria-hidden="true" />
                  <h3 className="font-title text-title-md text-navy-900">{group.title}</h3>
                </header>
                <div className="divide-y divide-light-outline-variant">
                  {group.items.map((item) => (
                    <details key={item.question} className="group px-gutter-lg py-3">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-label text-label-lg text-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-500">
                        <span>{item.question}</span>
                        <ChevronDown className="h-4 w-4 shrink-0 text-light-on-surface-variant transition-transform group-open:rotate-180" aria-hidden="true" />
                      </summary>
                      <div className="mt-2 font-body text-body-md leading-relaxed text-light-on-surface-variant">
                        {item.answer}
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <aside className="flex h-fit flex-col gap-gutter-md lg:col-span-4">
            <section className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-light-primary-container text-light-on-primary-container">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-title text-title-md text-navy-900">Fale com o suporte</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Não encontrou o que procurava? Envie um e-mail com o contexto (empresa, vaga ou candidatura) e
                respondemos em até 24h úteis (Growth) ou 4h úteis (Scale).
              </p>
              <a
                href="mailto:suporte@hirebridge.com.br"
                className="font-label text-label-md text-bridge-700 hover:underline"
              >
                suporte@hirebridge.com.br
              </a>
              <a
                href="mailto:suporte@hirebridge.com.br?subject=Ajuda%20-%20HireBridge"
                className="inline-flex w-fit items-center gap-1.5 rounded bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-bridge-600"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> Enviar e-mail ao suporte
              </a>
            </section>

            <section className="flex flex-col gap-2 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
              <h3 className="font-title text-title-md text-navy-900">Atalhos úteis</h3>
              <ul className="flex flex-col gap-1.5 font-label text-label-md">
                <li><Link href={`${base}/vagas/nova`} className="text-bridge-700 hover:underline">Criar nova vaga</Link></li>
                <li><Link href={`${base}/landing`} className="text-bridge-700 hover:underline">Gerenciar landing page</Link></li>
                <li><Link href={`${base}/dominio`} className="text-bridge-700 hover:underline">Configurar domínio próprio</Link></li>
                <li><Link href={`${base}/locais`} className="text-bridge-700 hover:underline">Cadastrar endereços</Link></li>
                <li><Link href={`${base}/perfil`} className="text-bridge-700 hover:underline">Editar perfil da empresa</Link></li>
                <li><Link href={`${base}/ia`} className="text-bridge-700 hover:underline">Assistente de IA</Link></li>
                <li><Link href={`${base}/analytics/relatorios`} className="text-bridge-700 hover:underline">Exportar relatórios</Link></li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </CompanyLayout>
  );
}
