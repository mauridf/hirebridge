"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, FileText, Handshake, LifeBuoy, Send, ShieldCheck, Video } from "lucide-react";

interface FaqItem {
  id: string;
  question: string;
  answer: React.ReactNode;
}

interface FaqCategory {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  items: FaqItem[];
}

const CATEGORIES: FaqCategory[] = [
  {
    id: "curriculo",
    title: "Currículo e ATS",
    description: "Como criar, editar, exportar e melhorar a pontuação do seu currículo.",
    icon: FileText,
    items: [
      {
        id: "cv-1",
        question: "Como crio um currículo a partir do meu perfil?",
        answer: (
          <>
            Acesse <Link href="/app/curriculos" className="text-bridge-700 hover:underline">Currículos</Link> e clique em
            &ldquo;Novo currículo&rdquo;. Escolha o título, o template e, se quiser, uma vaga-alvo para orientar a análise
            de palavras-chave. Ao selecionar &ldquo;Meu Perfil HireBridge&rdquo;, o conteúdo é preenchido com seus dados de
            perfil; com &ldquo;Começar em branco&rdquo;, o currículo nasce vazio.
          </>
        ),
      },
      {
        id: "cv-2",
        question: "Como baixar o currículo em PDF ou DOCX?",
        answer: (
          <>
            No editor, use &ldquo;Exportar PDF&rdquo; para gerar e baixar o PDF na hora. Na tela de preview, os botões
            &ldquo;Baixar PDF&rdquo; e &ldquo;Baixar DOCX&rdquo; geram o arquivo com o conteúdo salvo e iniciam o download.
          </>
        ),
      },
      {
        id: "cv-3",
        question: "O que é o score ATS e como melhorá-lo?",
        answer: (
          <>
            O score ATS (0–100) avalia se o seu currículo é legível por sistemas de triagem: parseabilidade,
            palavras-chave, experiência, formatação e completude. Na tela{" "}
            <Link href="/app/curriculos" className="text-bridge-700 hover:underline">Currículos</Link>, abra
            &ldquo;Analisar ATS&rdquo; para ver as palavras-chave encontradas e ausentes e as sugestões de melhoria. Inclua
            apenas competências que você realmente possui.
          </>
        ),
      },
      {
        id: "cv-4",
        question: "Consigo importar um currículo em PDF ou DOCX?",
        answer: (
          <>
            A extração automática de arquivos PDF/DOCX ainda não está disponível. Em{" "}
            <Link href="/app/curriculos/importar" className="text-bridge-700 hover:underline">Importar currículo</Link>, você
            pode validar o formato do arquivo e criar um currículo a partir dos dados do seu perfil HireBridge.
          </>
        ),
      },
    ],
  },
  {
    id: "candidaturas",
    title: "Candidaturas e vagas",
    description: "Candidatar-se, acompanhar o processo, salvar vagas, alertas e recomendações.",
    icon: Send,
    items: [
      {
        id: "app-1",
        question: "Como acompanho minhas candidaturas?",
        answer: (
          <>
            Em <Link href="/app/candidaturas" className="text-bridge-700 hover:underline">Candidaturas</Link> você vê todas
            as suas candidaturas e pode filtrar por em andamento, entrevistas e encerradas. Ao abrir uma candidatura,
            acompanhe a linha do tempo e o próximo passo do processo.
          </>
        ),
      },
      {
        id: "app-2",
        question: "Posso desistir de uma candidatura?",
        answer: (
          <>
            Sim. Na página da candidatura, clique em &ldquo;Desistir da vaga&rdquo; e confirme. A desistência é
            definitiva e a empresa é informada. Candidaturas já encerradas (contratadas, não selecionadas ou já
            retiradas) não podem ser alteradas.
          </>
        ),
      },
      {
        id: "app-3",
        question: "Onde encontro vagas recomendadas e meus matches?",
        answer: (
          <>
            As vagas recomendadas ficam em{" "}
            <Link href="/app/recomendadas" className="text-bridge-700 hover:underline">Recomendadas</Link>, e a explicação
            detalhada da compatibilidade (pontos fortes e lacunas) em{" "}
            <Link href="/app/matches" className="text-bridge-700 hover:underline">Meus matches</Link>. Complete seu perfil e
            cadastre skills para melhorar as sugestões.
          </>
        ),
      },
      {
        id: "app-4",
        question: "Como funcionam as vagas salvas e os alertas?",
        answer: (
          <>
            Use o botão &ldquo;Salvar&rdquo; nas vagas para revê-las depois em{" "}
            <Link href="/app/vagas-salvas" className="text-bridge-700 hover:underline">Vagas salvas</Link>. Em{" "}
            <Link href="/app/alertas" className="text-bridge-700 hover:underline">Alertas de vagas</Link> você cria alertas
            por palavras-chave, modelo de trabalho e frequência de envio por e-mail.
          </>
        ),
      },
    ],
  },
  {
    id: "entrevistas",
    title: "Entrevistas",
    description: "Convites, horários, modalidades e como entrar na sala.",
    icon: Video,
    items: [
      {
        id: "int-1",
        question: "Onde vejo minhas entrevistas agendadas?",
        answer: (
          <>
            Em <Link href="/app/entrevistas" className="text-bridge-700 hover:underline">Entrevistas</Link> aparecem as
            próximas entrevistas e o histórico de anteriores e encerradas, com data, horário, duração e modalidade
            (Vídeo, Telefone ou Presencial).
          </>
        ),
      },
      {
        id: "int-2",
        question: "Como entro na sala da entrevista?",
        answer: (
          <>
            Quando a entrevista é por vídeo e a empresa cadastrou um link, o botão &ldquo;Entrar na sala&rdquo; aparece no
            card da entrevista. Ele abre o link em uma nova aba. Entre alguns minutos antes do horário.
          </>
        ),
      },
      {
        id: "int-3",
        question: "Como reagendar ou confirmar presença?",
        answer: (
          <>
            O reagendamento e a confirmação são feitos diretamente com a empresa: responda o convite enviado por
            e-mail ou entre em contato com a pessoa recrutadora responsável. Ainda não há botão automático para isso
            nesta versão.
          </>
        ),
      },
    ],
  },
  {
    id: "propostas",
    title: "Propostas",
    description: "Recebimento, análise, aceite e recusa de propostas.",
    icon: Handshake,
    items: [
      {
        id: "offer-1",
        question: "Como recebo e respondo uma proposta?",
        answer: (
          <>
            As propostas aparecem em <Link href="/app/propostas" className="text-bridge-700 hover:underline">Propostas</Link>.
            Abra &ldquo;Revisar e responder&rdquo; para ver salário, benefícios, modelo de trabalho e data de início. Você
            pode aceitar ou recusar enquanto a proposta estiver dentro do prazo de validade.
          </>
        ),
      },
      {
        id: "offer-2",
        question: "Posso baixar a proposta em PDF?",
        answer: (
          <>
            O download em PDF da proposta ainda não está disponível. Ele será liberado após a contratação. Enquanto
            isso, os detalhes completos ficam disponíveis na tela da proposta.
          </>
        ),
      },
      {
        id: "offer-3",
        question: "O que acontece depois que aceito uma proposta?",
        answer: (
          <>
            A empresa é notificada da sua aceitação e a candidatura passa para a etapa de contratação. Acompanhe os
            próximos passos na página da candidatura e no seu e-mail.
          </>
        ),
      },
    ],
  },
  {
    id: "privacidade",
    title: "Privacidade e LGPD",
    description: "Visibilidade do perfil, página pública, consentimentos, exportação e exclusão de conta.",
    icon: ShieldCheck,
    items: [
      {
        id: "lgpd-1",
        question: "Quem pode ver meu perfil?",
        answer: (
          <>
            Você controla isso em{" "}
            <Link href="/app/perfil/privacidade" className="text-bridge-700 hover:underline">Perfil · Privacidade</Link>. As
            opções são: privado (só você), somente empresas onde você se candidatou e público para recrutadores. Em
            Configurações há também o botão &ldquo;Pausar perfil&rdquo;, que alterna entre privado e público.
          </>
        ),
      },
      {
        id: "lgpd-2",
        question: "O que é a página pública do currículo?",
        answer: (
          <>
            É um link compartilhável no formato <code className="font-mono">/p/seu-nome</code>. Por padrão ela fica
            privada; você decide quando publicar e quais blocos exibir (resumo, experiências e formação, skills e
            idiomas, contato) em{" "}
            <Link href="/app/perfil-publico" className="text-bridge-700 hover:underline">Editor do perfil público</Link>.
          </>
        ),
      },
      {
        id: "lgpd-3",
        question: "Como exporto ou excluo meus dados?",
        answer: (
          <>
            Em <Link href="/app/privacidade" className="text-bridge-700 hover:underline">Privacidade e dados</Link> você pode
            gerenciar consentimentos, solicitar o pacote de dados (portabilidade LGPD) e solicitar a exclusão da conta.
            A exclusão também pode ser solicitada em Configurações e os dados são anonimizados em até 15 dias úteis.
          </>
        ),
      },
      {
        id: "lgpd-4",
        question: "Como funcionam as notificações por e-mail?",
        answer: (
          <>
            Em <Link href="/app/configuracoes" className="text-bridge-700 hover:underline">Configurações</Link> você escolhe
            quais avisos receber (atualizações de candidaturas, vagas recomendadas e lembretes de entrevista) e a
            frequência do resumo de vagas.
          </>
        ),
      },
    ],
  },
];

export default function AjudaPage() {
  const [openId, setOpenId] = React.useState<string | null>(null);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-md text-navy-900">Central de ajuda</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Respostas rápidas sobre currículo, candidaturas, entrevistas, propostas e privacidade.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/ajuda"
            className="rounded border border-light-outline bg-light-surface px-4 py-2 font-label text-label-md text-navy-900 hover:bg-light-surface-container"
          >
            Central de ajuda pública
          </Link>
          <Link
            href="/contato"
            className="rounded bg-light-primary px-4 py-2 font-label text-label-md text-light-on-primary hover:bg-bridge-600"
          >
            Falar com o suporte
          </Link>
        </div>
      </div>

      <section className="flex items-center gap-3 rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-light-primary-container text-light-on-primary-container">
          <LifeBuoy className="h-5 w-5" />
        </span>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Não encontrou o que procurava? Acesse a{" "}
          <Link href="/contato" className="text-bridge-700 hover:underline">
            página de contato
          </Link>{" "}
          para falar com nossa equipe ou consulte as perguntas frequentes em{" "}
          <Link href="/ajuda" className="text-bridge-700 hover:underline">
            /ajuda
          </Link>
          .
        </p>
      </section>

      <div className="flex flex-col gap-gutter-lg">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <section
              key={cat.id}
              aria-labelledby={`faq-cat-${cat.id}`}
              className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg"
            >
              <header className="flex items-start gap-3 border-b border-light-outline-variant pb-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-light-primary-container text-light-on-primary-container">
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <h3 id={`faq-cat-${cat.id}`} className="font-headline text-headline-sm text-navy-900">
                    {cat.title}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{cat.description}</p>
                </div>
              </header>

              <div className="divide-y divide-light-outline-variant">
                {cat.items.map((item) => {
                  const open = openId === item.id;
                  return (
                    <div key={item.id}>
                      <button
                        type="button"
                        onClick={() => setOpenId(open ? null : item.id)}
                        aria-expanded={open}
                        aria-controls={`faq-panel-${item.id}`}
                        id={`faq-button-${item.id}`}
                        className="flex w-full items-center justify-between gap-3 py-3 text-left font-title text-title-md text-light-on-surface hover:text-bridge-700"
                      >
                        <span>{item.question}</span>
                        <ChevronDown
                          aria-hidden="true"
                          className={`h-4 w-4 shrink-0 text-light-on-surface-variant transition-transform ${
                            open ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {open && (
                        <div
                          id={`faq-panel-${item.id}`}
                          role="region"
                          aria-labelledby={`faq-button-${item.id}`}
                          className="pb-4 font-body text-body-md text-light-on-surface-variant"
                        >
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
