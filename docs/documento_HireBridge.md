# documento_HireBridge — Documento do Produto

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Baseado em:** [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md) (Seções 1–12, 18–32, 38–44)

> Este documento descreve o **produto-alvo**: problema, visão, personas, jornadas, requisitos funcionais e não funcionais, casos de uso, regras de negócio, UX, métricas e posicionamento. É a referência para discovery, desenvolvimento, QA e aceite.

---

## 1. Objetivo

Definir o HireBridge como produto de software: para quem existe, que problema resolve, o que faz, como se comporta, quais regras obedece e como medimos sucesso.

---

## 2. Escopo

**Inclui (MVP):**

- Plataforma web multiempresa para empresas, gestores, candidatos e SuperAdmin.
- Cadastro e gestão de empresas, equipes e convites.
- Cadastro, publicação e gestão de vagas.
- Landing page pública por empresa com vagas e candidatura.
- Perfil de candidato, currículo ATS e candidaturas.
- Pipeline ATS, entrevistas, propostas e banco de talentos.
- Matching explicável, busca e assistente de IA.
- Dashboards e analytics por persona.
- Planos, assinatura, créditos e cobrança.
- Notificações, auditoria, LGPD, moderação e administração.

**Não inclui (MVP):**

- App mobile nativo, chat em tempo real, videoconferência nativa.
- Folha de pagamento, eSocial, onboarding pós-contratação.
- Marketplace de recrutadores, sistema de afiliados.
- White-label completo, SSO SAML, multi-região.
- Assinatura eletrônica com validade jurídica avançada.

---

## 3. Visão

### 3.1 Declaração

> **HireBridge é a ponte entre talento e oportunidade.** Uma plataforma onde a empresa publica vagas com página pública profissional, o candidato constrói um currículo que passa nos filtros automáticos e ambos acompanham cada etapa até a contratação — com dados, IA e privacidade.

### 3.2 O problema central

```text
Empresa divulga no WhatsApp  →  candidato se perde  →  currículo em Word  →  planilha  →  e-mail
        │                              │                    │                  │            │
        └──────────── sem página, sem funil, sem métrica, sem retorno ao candidato ────────┘
```

### 3.3 A proposta

```text
Empresa → Vaga → Landing page → Candidato → Currículo ATS → Candidatura
       → Triagem → Entrevista → Proposta → Contratação → Métricas → Melhor contratação
```

### 3.4 Princípios

1. **O candidato é gente, não “recurso”.** Toda decisão considera experiência e dignidade.
2. **A empresa precisa de clareza, não de complexidade.** O fluxo essencial cabe em uma tela.
3. **IA acelera; humano decide.** Nenhuma reprovação automática por IA.
4. **Dado tem dono e finalidade.** Coleta mínima, consentimento e retenção.
5. **Multiempresa é isolamento, não filtro de tela.** O backend garante.
6. **Métrica sem origem é opinião.** Todo número é rastreável.
7. **Acessibilidade e mobile-first não são extras.** São requisito.

---

## 4. Personas

### 4.1 Mauricio — SuperAdmin / fundador (primária)

**Perfil:** 30–45 anos, desenvolvedor e sócio da Sunkanmi Solutions. Opera o produto, o suporte, a cobrança e a evolução.

**Um dia típico:** verifica o cockpit, responde suporte, revisa empresas suspeitas, acompanha MRR e uso de IA, decide prioridades.

**Dores:** não saber se o negócio cresce; descobrir fraude tarde; custo de IA fora de controle; não ter visão de funil.

**Desejos:** cockpit único, alertas, moderação, relatórios, controle defeature flags.

**Critérios de sucesso:** MRR crescente, churn baixo, zero incidente de isolamento, custo de IA sob controle.

### 4.2 Renata — Gestora de vagas em consultoria (primária B2B)

**Perfil:** 32–45 anos, consultora de RH que atende 5–15 PMEs. Cadastra vagas, triagem, entrevista e reporta ao cliente.

**Dores:** planilhas por cliente, risco de misturar dados, retrabalho de divulgação, cliente cobrando status.

**Desejos:** trocar de empresa com um clique, landing page por cliente, pipeline claro, relatório pronto.

**Frase típica:** “Preciso mostrar para o cliente o que aconteceu com cada candidato.”

### 4.3 Carlos — Gestor interno de uma empresa (primária B2B)

**Perfil:** 35–55 anos, gerente de RH ou dono de PME. Contrata 1–20 vagas por ano.

**Dores:** pouca estrutura, vaga esquecida, candidato sem resposta, não sabe onde divulgar.

**Desejos:** publicar rápido, receber candidatos organizados, contratar sem achismo.

**Frase típica:** “Quero a vaga no ar hoje e os candidatos organizados amanhã.”

### 4.4 Ana — Candidata ativa (primária B2C)

**Perfil:** 22–35 anos, em transição ou buscando recolocação. Envia muitos currículos e recebe poucas respostas.

**Dores:** currículo rejeitado por robô, não sabe o motivo, perde o status das candidaturas.

**Desejos:** currículo que passa, vagas compatíveis, transparência e retorno.

**Frase típica:** “Já mandei 50 currículos e não sei por que não me chamam.”

### 4.5 Diego — Candidato passivo (secundária B2C)

**Perfil:** 28–40 anos, empregado, tech ou especialista. Não procura ativamente, mas quer saber oportunidades.

**Dores:** não sabe seu valor de mercado, não quer expor busca.

**Desejos:** perfil confidencial, alertas de vagas, match antes de se candidatar.

### 4.6 Beatriz — Recrutadora da equipe (secundária B2B)

**Perfil:** 25–35 anos, recrutadora. Faz triagem e agenda entrevistas.

**Dores:** retrabalho, falta de contexto, agenda desorganizada.

**Desejos:** fila de triagem, scorecard, lembretes, notas rápidas.

### 4.7 Visitante — candidato não autenticado

**Perfil:** chegou por link, busca, rede social ou indicação. Quer ver a vaga e se candidatar.

**Dores:** cadastro longo, perda de contexto, desconfiança.

**Desejos:** ver a vaga completa, candidatar-se em poucos passos, saber que os dados estão seguros.

---

## 5. Jornadas

### 5.1 Jornada da empresa (primeira vaga)

```mermaid
flowchart LR
    A[Criar conta] --> B[Cadastrar empresa]
    B --> C[Endereço + contato]
    C --> D[Publicar 1ª vaga]
    D --> E[Landing page automática]
    E --> F[Receber candidaturas]
    F --> G[Triagem]
    G --> H[Entrevista]
    H --> I[Proposta]
    I --> J[Contratado]
    J --> K[Dashboard]
```

**Tempo-alvo:** < 10 minutos até a vaga publicada.

### 5.2 Jornada do candidato vindo da landing page

```mermaid
flowchart TD
    A[Clica no link da empresa] --> B[Landing page]
    B --> C[Vê a vaga]
    C --> D{Está logado?}
    D -- Não --> E[Cadastro/Login com intent]
    E --> F[Auto-login]
    F --> G[Volta à vaga]
    D -- Sim --> G
    G --> H[Completa perfil mínimo]
    H --> I[Revisa currículo]
    I --> J[Candidata-se]
    J --> K[Acompanha status]
```

**Regra:** o candidato nunca perde a vaga de interesse após o cadastro.

### 5.3 Jornada do gestor multiempresa

```mermaid
flowchart LR
    A[Login] --> B{Tem mais de uma empresa?}
    B -- Sim --> C[Seletor de empresa]
    B -- Não --> D[Dashboard da empresa]
    C --> D
    D --> E[Vagas / candidatos / landing / analytics]
    E --> F[Trocar empresa no header]
    F --> C
```

**Regra:** nenhuma tela mistura dados de empresas diferentes.

### 5.4 Jornada do SuperAdmin

```mermaid
flowchart LR
    A[Login + MFA] --> B[Cockpit]
    B --> C[MRR e crescimento]
    B --> D[Empresas e vagas]
    B --> E[Usuários e suporte]
    B --> F[IA e custos]
    B --> G[Moderação e LGPD]
    B --> H[Auditoria e saúde]
```

---

## 6. Requisitos Funcionais

> Prioridade: **P0** (MVP obrigatório), **P1** (MVP desejável), **P2** (fase 2), **P3** (fase 3+).

### 6.1 Identidade e Acesso — `RF-IAM`

| ID | P | Requisito |
|---|---|---|
| RF-IAM-001 | P0 | Cadastro de candidato com nome, e-mail, senha e consentimento LGPD |
| RF-IAM-002 | P0 | Cadastro de empresa cria usuário `owner`, empresa e assinatura trial de 14 dias |
| RF-IAM-003 | P0 | E-mail é único globalmente e verificado antes de publicar vaga/candidatar-se |
| RF-IAM-004 | P0 | Senha com Argon2id e política mínima de 10 caracteres, com bloqueio de senhas comuns |
| RF-IAM-005 | P0 | Login com access token (15 min) e refresh token rotativo (7 dias) |
| RF-IAM-006 | P0 | Recuperação de senha com token de uso único (30 min) |
| RF-IAM-007 | P0 | Sessões ativas listadas e revogáveis pelo usuário |
| RF-IAM-008 | P0 | MFA TOTP opcional para candidato e obrigatório para SuperAdmin |
| RF-IAM-009 | P0 | Bloqueio progressivo após 5 tentativas de login inválidas |
| RF-IAM-010 | P0 | Consentimentos LGPD versionados por finalidade |
| RF-IAM-011 | P0 | Contexto ativo (empresa) validado em toda requisição |
| RF-IAM-012 | P1 | Login social Google (candidato) |
| RF-IAM-013 | P1 | Convite de equipe com token de 7 dias |
| RF-IAM-014 | P2 | Login social LinkedIn |
| RF-IAM-015 | P3 | SSO SAML/OIDC para Enterprise |

### 6.2 Empresas e Equipe — `RF-COM`

| ID | P | Requisito |
|---|---|---|
| RF-COM-001 | P0 | Cadastro de empresa com razão social, nome fantasia, slug único e CNPJ opcional |
| RF-COM-002 | P0 | Endereço completo com CEP, logradouro, número, complemento, bairro, cidade, UF, país |
| RF-COM-003 | P0 | Geocodificação do endereço com latitude/longitude e mapa |
| RF-COM-004 | P0 | Contatos da empresa: telefone, e-mail, site e redes sociais |
| RF-COM-005 | P0 | Logo e capa com upload validado |
| RF-COM-006 | P0 | Segmento, porte, descrição, ano de fundação e benefícios |
| RF-COM-007 | P0 | Vínculo usuário ↔ empresa com papel (`owner`, `admin`, `recruiter`, `viewer`) |
| RF-COM-008 | P0 | Um usuário pode ter vínculo com várias empresas |
| RF-COM-009 | P0 | Troca de empresa ativa sem perder o contexto e sem misturar dados |
| RF-COM-010 | P0 | Convite por e-mail com expiração e aceite |
| RF-COM-011 | P0 | Remoção de membro revoga acesso imediatamente |
| RF-COM-012 | P0 | Suspensão de empresa bloqueia escrita e preserva leitura |
| RF-COM-013 | P0 | Exclusão de empresa é soft delete e despublica vagas/páginas |
| RF-COM-014 | P1 | Múltiplos endereços/unidades por empresa |
| RF-COM-015 | P1 | Verificação de domínio de e-mail corporativo |
| RF-COM-016 | P1 | Transferência de titularidade |
| RF-COM-017 | P2 | Hierarquia de equipes e permissões granulares |
| RF-COM-018 | P3 | White-label da empresa no portal |

### 6.3 Vagas — `RF-JOB`

| ID | P | Requisito |
|---|---|---|
| RF-JOB-001 | P0 | Criar vaga vinculada a uma empresa |
| RF-JOB-002 | P0 | Título, área, descrição, responsabilidades e requisitos |
| RF-JOB-003 | P0 | Grau de instrução mínimo |
| RF-JOB-004 | P0 | Senioridade (`estágio`, `júnior`, `pleno`, `sênior`, `especialista`, `liderança`) |
| RF-JOB-005 | P0 | Modelo de trabalho (`presencial`, `híbrido`, `remoto`) |
| RF-JOB-006 | P0 | Período (`integral`, `meio período`, `noturno`, `turno`, `flexível`, `escala`) |
| RF-JOB-007 | P0 | Tipo de contrato (`CLT`, `PJ`, `estágio`, `aprendiz`, `temporário`, `freelancer`) |
| RF-JOB-008 | P0 | Endereço/localização da vaga com geocodificação e mapa |
| RF-JOB-009 | P0 | Vaga remota pode ter localização “Brasil” ou “América Latina” |
| RF-JOB-010 | P0 | Faixa salarial opcional, com opção de ocultar |
| RF-JOB-011 | P0 | Benefícios cadastráveis e exibíveis |
| RF-JOB-012 | P0 | Skills obrigatórias e desejáveis com peso e nível |
| RF-JOB-013 | P0 | Idiomas e certificações desejadas |
| RF-JOB-014 | P0 | Perguntas de triagem com resposta eliminatória ou classificatória |
| RF-JOB-015 | P0 | Etapas do pipeline configuráveis por vaga |
| RF-JOB-016 | P0 | Contato do responsável pela vaga (nome, e-mail, telefone) |
| RF-JOB-017 | P0 | Número de vagas, prazo de candidatura e urgência |
| RF-JOB-018 | P0 | Estados `draft`, `published`, `paused`, `closed`, `archived` com transições válidas |
| RF-JOB-019 | P0 | Publicação exige campos mínimos e pelo menos uma localização |
| RF-JOB-020 | P0 | Duplicar vaga preservando configurações |
| RF-JOB-021 | P0 | Vaga publicada aparece na landing page e na busca pública |
| RF-JOB-022 | P1 | Vaga em destaque (add-on pago) |
| RF-JOB-023 | P1 | Vaga confidencial (empresa oculta até triagem) |
| RF-JOB-024 | P1 | Agendamento de publicação e encerramento |
| RF-JOB-025 | P2 | Integração com boards externos (LinkedIn, Indeed) |

### 6.4 Páginas Públicas — `RF-PUB`

| ID | P | Requisito |
|---|---|---|
| RF-PUB-001 | P0 | Landing page pública por empresa em `/empresas/{slug}` |
| RF-PUB-002 | P0 | Exibe apenas vagas publicadas da própria empresa |
| RF-PUB-003 | P0 | Hero, sobre, cultura, benefícios, localização e vagas |
| RF-PUB-004 | P0 | SEO: title, description, canonical, Open Graph e Twitter Card |
| RF-PUB-005 | P0 | JSON-LD `Organization` e `JobPosting` por vaga |
| RF-PUB-006 | P0 | Mapa com localização da empresa/vagas |
| RF-PUB-007 | P0 | CTA “Candidatar-se” leva à vaga e preserva intenção |
| RF-PUB-008 | P0 | Editor de página com blocos e preview |
| RF-PUB-009 | P0 | Publicar/despublicar com versionamento |
| RF-PUB-010 | P0 | Analytics de visitas e cliques |
| RF-PUB-011 | P1 | Domínio próprio (Scale) |
| RF-PUB-012 | P1 | Perfil público de candidato opt-in em `/p/{slug}` |
| RF-PUB-013 | P2 | Embed de vagas no site da empresa |
| RF-PUB-014 | P3 | Blog/carreiras com conteúdo |

### 6.5 Candidatos — `RF-CND`

| ID | P | Requisito |
|---|---|---|
| RF-CND-001 | P0 | Perfil com nome, e-mail, telefone, endereço e data de nascimento opcional |
| RF-CND-002 | P0 | Headline, resumo profissional e links (LinkedIn, GitHub, portfólio) |
| RF-CND-003 | P0 | Experiências profissionais com cargo, empresa, período, modelo e conquistas |
| RF-CND-004 | P0 | Formação acadêmica com instituição, curso, nível e período |
| RF-CND-005 | P0 | Skills com nível e anos de experiência |
| RF-CND-006 | P0 | Idiomas com proficiência |
| RF-CND-007 | P0 | Certificações com emissor, data e URL |
| RF-CND-008 | P0 | Projetos com descrição, link e tecnologias |
| RF-CND-009 | P0 | Preferências: cargos, localidades, modelo, contrato, salário e disponibilidade |
| RF-CND-010 | P0 | Upload de currículo existente (PDF/DOCX) com parsing assistido |
| RF-CND-011 | P0 | Completude do perfil calculada e exibida |
| RF-CND-012 | P0 | Visibilidade do perfil (`private`, `applied_only`, `public`) |
| RF-CND-013 | P0 | Candidato pode se candidatar com perfil mínimo e completar depois |
| RF-CND-014 | P0 | Candidato pode se descadastrar e solicitar exclusão |
| RF-CND-015 | P1 | Importação de currículo por LinkedIn (PDF) |
| RF-CND-016 | P1 | Perfil público com slug e SEO |
| RF-CND-017 | P2 | Recomendações de curso/skill com base em lacunas |
| RF-CND-018 | P2 | Testes de perfil comportamental opcionais |

### 6.6 Currículos ATS — `RF-RSM`

| ID | P | Requisito |
|---|---|---|
| RF-RSM-001 | P0 | Gerar currículo a partir do perfil |
| RF-RSM-002 | P0 | Templates ATS-safe: uma coluna, sem foto/tabela/ícone |
| RF-RSM-003 | P0 | Escolher template e ordem das seções |
| RF-RSM-004 | P0 | Score ATS de 0–100 com cinco dimensões |
| RF-RSM-005 | P0 | Relatório de problemas e sugestões acionáveis |
| RF-RSM-006 | P0 | Análise por vaga-alvo com palavras-chave ausentes |
| RF-RSM-007 | P0 | Tailoring ético: reorganiza e destaca, nunca inventa |
| RF-RSM-008 | P0 | Preview fiel ao PDF |
| RF-RSM-009 | P0 | Exportação PDF e DOCX |
| RF-RSM-010 | P0 | Múltiplos currículos por candidato |
| RF-RSM-011 | P0 | Currículo anexado à candidatura |
| RF-RSM-012 | P1 | Carta de apresentação gerada |
| RF-RSM-013 | P1 | Link público do currículo com expiração |
| RF-RSM-014 | P2 | Currículo em inglês |
| RF-RSM-015 | P3 | Currículo em outros idiomas |

### 6.7 Candidaturas e ATS — `RF-ATS`

| ID | P | Requisito |
|---|---|---|
| RF-ATS-001 | P0 | Candidatura com currículo, carta opcional e respostas de triagem |
| RF-ATS-002 | P0 | Uma candidatura por candidato/vaga (idempotente) |
| RF-ATS-003 | P0 | Candidato pode desistir enquanto não contratado |
| RF-ATS-004 | P0 | Empresa vê candidaturas somente da empresa ativa |
| RF-ATS-005 | P0 | Pipeline com etapas configuráveis e ordem |
| RF-ATS-006 | P0 | Movimentação de etapa com histórico e autor |
| RF-ATS-007 | P0 | Reprovação com motivo obrigatório |
| RF-ATS-008 | P0 | Banco de talentos com consentimento e tags |
| RF-ATS-009 | P0 | Notas internas visíveis apenas à empresa |
| RF-ATS-010 | P0 | Timeline completa da candidatura |
| RF-ATS-011 | P0 | Filtros por etapa, vaga, origem, score e data |
| RF-ATS-012 | P0 | Visualização kanban e lista |
| RF-ATS-013 | P0 | Origem da candidatura (landing, busca, direto, indicação, IA) |
| RF-ATS-014 | P0 | SLA por etapa com alerta de atraso |
| RF-ATS-015 | P0 | Exportação CSV de candidaturas |
| RF-ATS-016 | P1 | Motivos de reprovação padronizados |
| RF-ATS-017 | P1 | Duplicidade de candidato detectada por e-mail/telefone |
| RF-ATS-018 | P2 | Regras automáticas de triagem |
| RF-ATS-019 | P2 | Agrupamento de candidatos por vaga/etapa |

### 6.8 Entrevistas e Propostas — `RF-ITV`

| ID | P | Requisito |
|---|---|---|
| RF-ITV-001 | P0 | Agendar entrevista com data, duração, modalidade e responsável |
| RF-ITV-002 | P0 | Link de videoconferência ou endereço presencial |
| RF-ITV-003 | P0 | Convidar candidato e entrevistadores por e-mail |
| RF-ITV-004 | P0 | Reagendar e cancelar com justificativa |
| RF-ITV-005 | P0 | Scorecard com critérios e nota |
| RF-ITV-006 | P0 | Feedback estruturado e recomendação |
| RF-ITV-007 | P0 | Histórico de entrevistas por candidatura |
| RF-ITV-008 | P0 | Proposta com cargo, salário, benefícios, contrato e início |
| RF-ITV-009 | P0 | Envio de proposta e aceite/recusa pelo candidato |
| RF-ITV-010 | P0 | Expiração de proposta |
| RF-ITV-011 | P1 | Modelos de scorecard por tipo de vaga |
| RF-ITV-012 | P1 | Integração com Google Calendar/Outlook |
| RF-ITV-013 | P2 | Kit de entrevista gerado por IA |
| RF-ITV-014 | P3 | Assinatura eletrônica da proposta |

### 6.9 Matching — `RF-MTC`

| ID | P | Requisito |
|---|---|---|
| RF-MTC-001 | P0 | Score de compatibilidade candidato ↔ vaga de 0–100 |
| RF-MTC-002 | P0 | Breakdown por skills, experiência, formação, localização, salário e idiomas |
| RF-MTC-003 | P0 | Filtros eliminatórios (must-have) separados do score |
| RF-MTC-004 | P0 | Explicação textual do score |
| RF-MTC-005 | P0 | Ranking de candidatos por vaga para a empresa |
| RF-MTC-006 | P0 | Ranking de vagas por candidato |
| RF-MTC-007 | P0 | Atualização do score quando perfil/vaga muda |
| RF-MTC-008 | P1 | Feedback do usuário sobre utilidade do match |
| RF-MTC-009 | P2 | Aprendizado com contratações reais |
| RF-MTC-010 | P2 | Matching entre talentos e vagas futuras (alertas) |

### 6.10 Busca — `RF-SRC`

| ID | P | Requisito |
|---|---|---|
| RF-SRC-001 | P0 | Busca pública de vagas por texto, local, modelo, contrato e área |
| RF-SRC-002 | P0 | Busca de empresas por nome/segmento |
| RF-SRC-003 | P0 | Busca de talentos pela empresa com filtros de skills e localização |
| RF-SRC-004 | P0 | Busca semântica com pgvector + full-text |
| RF-SRC-005 | P0 | Ordenação por relevância, data e salário |
| RF-SRC-006 | P1 | Sugestões e autocomplete |
| RF-SRC-007 | P1 | Busca salva e alertas |
| RF-SRC-008 | P2 | Busca booleana avançada |

### 6.11 IA — `RF-AI`

| ID | P | Requisito |
|---|---|---|
| RF-AI-001 | P0 | Gerar descrição de vaga a partir de título, área e contexto |
| RF-AI-002 | P0 | Sugerir perguntas de triagem |
| RF-AI-003 | P0 | Analisar currículo e sugerir melhorias |
| RF-AI-004 | P0 | Explicar match em linguagem natural |
| RF-AI-005 | P0 | Gerar resumo de candidato para o recrutador |
| RF-AI-006 | P0 | Marcar todo conteúdo gerado como rascunho revisável |
| RF-AI-007 | P0 | Registrar uso, tokens, custo e latência por empresa |
| RF-AI-008 | P0 | Aplicar limites por plano e créditos |
| RF-AI-009 | P0 | Não usar atributos protegidos em análises |
| RF-AI-010 | P1 | Gerar kit de entrevista |
| RF-AI-011 | P1 | Gerar carta de apresentação |
| RF-AI-012 | P1 | Chat de carreira para candidato |
| RF-AI-013 | P2 | Detecção de linguagem discriminatória na vaga |
| RF-AI-014 | P2 | Tradução de currículo/vaga |
| RF-AI-015 | P3 | Agente de sourcing |

### 6.12 Analytics — `RF-ANA`

| ID | P | Requisito |
|---|---|---|
| RF-ANA-001 | P0 | Dashboard da empresa com período selecionável |
| RF-ANA-002 | P0 | Vagas ativas, candidaturas, entrevistas, propostas e contratações |
| RF-ANA-003 | P0 | Funil de conversão por etapa |
| RF-ANA-004 | P0 | Origem das candidaturas |
| RF-ANA-005 | P0 | Tempo médio por etapa e tempo até contratação |
| RF-ANA-006 | P0 | Visitas e conversão da landing page |
| RF-ANA-007 | P0 | Dashboard do candidato |
| RF-ANA-008 | P0 | Cockpit do SuperAdmin |
| RF-ANA-009 | P0 | Exportação CSV/PDF |
| RF-ANA-010 | P1 | Comparativo entre vagas e períodos |
| RF-ANA-011 | P1 | Relatório de diversidade agregado e anônimo |
| RF-ANA-012 | P2 | Benchmark de mercado |
| RF-ANA-013 | P2 | Relatórios agendados por e-mail |

### 6.13 Billing — `RF-BIL`

| ID | P | Requisito |
|---|---|---|
| RF-BIL-001 | P0 | Planos B2B e B2C com limites e features |
| RF-BIL-002 | P0 | Assinatura trial de 14 dias para empresa |
| RF-BIL-003 | P0 | Checkout via Asaas (PIX, boleto, cartão) |
| RF-BIL-004 | P0 | Webhooks assinados e idempotentes |
| RF-BIL-005 | P0 | Faturas e histórico de pagamentos |
| RF-BIL-006 | P0 | Upgrade/downgrade com pró-rata |
| RF-BIL-007 | P0 | Cancelamento com acesso até o fim do período |
| RF-BIL-008 | P0 | Créditos de IA com extrato |
| RF-BIL-009 | P0 | Limites aplicados na API e na UI |
| RF-BIL-010 | P1 | Cupons e descontos |
| RF-BIL-011 | P1 | Dunning e recuperação de inadimplência |
| RF-BIL-012 | P2 | Nota fiscal automática |
| RF-BIL-013 | P3 | Stripe internacional |

### 6.14 Administração — `RF-ADM`

| ID | P | Requisito |
|---|---|---|
| RF-ADM-001 | P0 | Cockpit com MRR, ARR, empresas, vagas, candidatos e candidaturas |
| RF-ADM-002 | P0 | Gestão de empresas e status |
| RF-ADM-003 | P0 | Gestão de usuários e status |
| RF-ADM-004 | P0 | Gestão de vagas e moderação |
| RF-ADM-005 | P0 | Gestão de planos e assinaturas |
| RF-ADM-006 | P0 | Uso e custo de IA por empresa |
| RF-ADM-007 | P0 | Fila de moderação e denúncias |
| RF-ADM-008 | P0 | Solicitações LGPD |
| RF-ADM-009 | P0 | Auditoria consultável e imutável |
| RF-ADM-010 | P0 | Feature flags |
| RF-ADM-011 | P0 | Saúde do sistema e jobs |
| RF-ADM-012 | P0 | Impersonation somente leitura, com justificativa e auditoria |
| RF-ADM-013 | P1 | Comunicados e notificações em massa |
| RF-ADM-014 | P1 | Suporte e tickets |
| RF-ADM-015 | P2 | Relatórios financeiros avançados |

### 6.15 Notificações — `RF-NTF`

| ID | P | Requisito |
|---|---|---|
| RF-NTF-001 | P0 | Notificação in-app com contador |
| RF-NTF-002 | P0 | E-mail transacional para eventos críticos |
| RF-NTF-003 | P0 | Preferências por tipo e canal |
| RF-NTF-004 | P0 | Digest diário/semanal opcional |
| RF-NTF-005 | P0 | Links diretos para a ação |
| RF-NTF-006 | P1 | Push web (PWA) |
| RF-NTF-007 | P2 | WhatsApp Business |
| RF-NTF-008 | P3 | SMS |

### 6.16 Integrações — `RF-INT`

| ID | P | Requisito |
|---|---|---|
| RF-INT-001 | P0 | Upload de arquivos com URL assinada |
| RF-INT-002 | P0 | Geocoding e reverse geocoding |
| RF-INT-003 | P0 | Consulta de CEP |
| RF-INT-004 | P0 | E-mail transacional |
| RF-INT-005 | P0 | Webhooks de saída assinados |
| RF-INT-006 | P1 | API keys por empresa |
| RF-INT-007 | P1 | Integração com Google Calendar |
| RF-INT-008 | P2 | Importação de vagas via CSV/API |
| RF-INT-009 | P2 | ATS externo (webhook bidirecional) |
| RF-INT-010 | P3 | LinkedIn RSC e Indeed |

### 6.17 Auditoria e LGPD — `RF-AUD`

| ID | P | Requisito |
|---|---|---|
| RF-AUD-001 | P0 | Registrar ações sensíveis com ator, empresa, entidade e diff |
| RF-AUD-002 | P0 | Auditoria imutável e consultável pelo SuperAdmin |
| RF-AUD-003 | P0 | Exportação de dados do titular em JSON/PDF |
| RF-AUD-004 | P0 | Exclusão/anonimização com prazo e exceções legais |
| RF-AUD-005 | P0 | Retenção configurável por tipo de dado |
| RF-AUD-006 | P0 | Consentimento registrado com versão, data e IP |
| RF-AUD-007 | P0 | Bloqueio de acesso de empresa suspensa |
| RF-AUD-008 | P1 | Relatório de impacto (RIPD) |
| RF-AUD-009 | P2 | Data mapping automatizado |

---

## 7. Regras de Negócio

| ID | Regra |
|---|---|
| RN-001 | E-mail é único globalmente; contas duplicadas são mescladas apenas por solicitação do titular. |
| RN-002 | Um usuário pode ser candidato e gestor ao mesmo tempo; o contexto ativo define a experiência. |
| RN-003 | Todo dado operacional pertence a exatamente uma empresa. |
| RN-004 | Uma vaga pertence a exatamente uma empresa e não pode ser transferida entre empresas. |
| RN-005 | Publicar vaga exige título, descrição, requisitos, tipo de contrato, modelo, período, localização e contato. |
| RN-006 | Vaga remota pode omitir endereço, mas deve informar o país/região. |
| RN-007 | Salário mínimo não pode ser maior que o máximo; se oculto, não aparece em páginas públicas. |
| RN-008 | Uma candidatura por candidato/vaga; reaplicação após desistência é permitida uma vez, com registro. |
| RN-009 | Candidato não pode se candidatar a vaga `closed`, `archived` ou `paused`. |
| RN-010 | Empresa só vê candidaturas, perfis e currículos de candidatos que se candidataram ou autorizaram busca. |
| RN-011 | Contato do candidato é visível à empresa somente após candidatura ou consentimento explícito para busca. |
| RN-012 | Reproviação exige motivo; o candidato recebe comunicação respeitosa. |
| RN-013 | Banco de talentos exige consentimento específico e prazo de retenção. |
| RN-014 | Vagas encerradas preservam candidaturas e histórico por 24 meses. |
| RN-015 | Exclusão de empresa é lógica; dados são anonimizados após o prazo legal. |
| RN-016 | Empresa suspensa não pode publicar, editar ou convidar; leitura permanece. |
| RN-017 | SuperAdmin acessa tudo, mas toda ação é auditada e impersonation é somente leitura. |
| RN-018 | Conteúdo de IA é rascunho até revisão humana; nunca é publicado automaticamente. |
| RN-019 | Atributos protegidos não entram no matching, ranking ou score. |
| RN-020 | Match deve ser explicável por critério e nunca usar dados sensíveis. |
| RN-021 | Score ATS mede legibilidade e aderência, não valor do profissional. |
| RN-022 | Tailoring não pode criar experiência, formação, certificação ou skill inexistente. |
| RN-023 | Limites de plano são aplicados no backend; a UI apenas antecipa. |
| RN-024 | Créditos de IA são consumidos por chamada bem-sucedida; falha não consome. |
| RN-025 | Assinatura cancelada mantém acesso até o fim do período pago. |
| RN-026 | Inadimplência acima de 15 dias suspende escrita, preserva leitura e dados. |
| RN-027 | Toda landing page exibe apenas vagas publicadas da empresa dona do slug. |
| RN-028 | Domínio próprio exige verificação DNS e plano Scale. |
| RN-029 | Landing page não pode conter conteúdo ilegal, discriminatório ou fraudulento. |
| RN-030 | Denúncia de vaga gera revisão em até 48h e pode pausar a vaga. |
| RN-031 | Consentimento pode ser revogado; a revogação impede novos usos, mas não apaga obrigações legais. |
| RN-032 | Menores de 16 anos não podem se cadastrar sem representante legal. |
| RN-033 | Dados de saúde (PcD) são opcionais, separados e de acesso restrito. |
| RN-034 | Currículo e perfil são propriedade do candidato; a empresa recebe licença de uso para o processo. |
| RN-035 | Candidato pode solicitar exclusão; candidaturas em processo podem ser anonimizadas. |
| RN-036 | Toda mudança de etapa gera evento imutável na timeline. |
| RN-037 | Entrevista cancelada não conta para SLA; reagendamento conta. |
| RN-038 | Proposta aceita encerra o processo como contratado e notifica ambos. |
| RN-039 | Proposta expirada não pode ser aceita sem reenvio. |
| RN-040 | Uma empresa pode ter várias unidades, mas a vaga aponta para uma localização primária. |
| RN-041 | O mesmo e-mail pode receber convites de empresas diferentes; o aceite é por empresa. |
| RN-042 | Remover membro não apaga o histórico de ações dele; apenas revoga o acesso. |
| RN-043 | Métricas de empresa nunca incluem dados de outra empresa, nem agregados identificáveis. |
| RN-044 | Relatórios de diversidade são agregados e suprimem grupos com menos de 5 pessoas. |
| RN-045 | Exportação LGPD inclui dados fornecidos, derivados e logs de consentimento. |
| RN-046 | Exclusão LGPD preserva registros fiscais e de auditoria pelo prazo legal, sem dados pessoais desnecessários. |
| RN-047 | Toda requisição autenticada tem correlação, ator e empresa para auditoria. |
| RN-048 | Busca pública não indexa currículos nem perfis privados. |
| RN-049 | Perfil público de candidato é opt-in, indexável e removível a qualquer momento. |
| RN-050 | O sistema deve continuar operando em modo degradado se IA, mapas ou e-mail falharem. |

---

## 8. Requisitos Não Funcionais

| ID | Categoria | Requisito |
|---|---|---|
| RNF-01 | Performance | API p95 < 300 ms e p99 < 800 ms para operações CRUD |
| RNF-02 | Performance | Busca de vagas p95 < 400 ms com 100 mil vagas |
| RNF-03 | Performance | Landing page LCP < 2,5 s em 4G; INP < 200 ms; CLS < 0,1 |
| RNF-04 | Disponibilidade | 99,5% no MVP; 99,9% no plano Scale |
| RNF-05 | Escalabilidade | Suportar 10 mil empresas, 100 mil vagas, 1 milhão de candidatos e 5 milhões de candidaturas no ano 2 |
| RNF-06 | Segurança | OWASP ASVS nível 2; pentest antes do GA |
| RNF-07 | Privacidade | LGPD by design e by default; RIPD para dados sensíveis |
| RNF-08 | Acessibilidade | WCAG 2.2 AA em todas as telas |
| RNF-09 | Responsividade | Mobile-first; suporte a 320 px–2560 px |
| RNF-10 | Compatibilidade | Últimas 2 versões de Chrome, Edge, Firefox e Safari |
| RNF-11 | Observabilidade | Logs estruturados, métricas, traces e alertas |
| RNF-12 | Resiliência | Retry com backoff, circuit breaker para IA/geocoding/e-mail |
| RNF-13 | Backup | RPO ≤ 24h, RTO ≤ 4h no MVP; RPO ≤ 1h no Scale |
| RNF-14 | Auditoria | Retenção de 2 anos, imutável |
| RNF-15 | Internacionalização | pt-BR no MVP; arquitetura preparada para en-US/es |
| RNF-16 | SEO | SSR/ISR nas páginas públicas, sitemap, robots e canonical |
| RNF-17 | Custo | Custo de infraestrutura < 15% da receita no MVP |
| RNF-18 | Manutenibilidade | Cobertura de testes ≥ 80% no domínio crítico |
| RNF-19 | Portabilidade | Docker; sem dependência de serviço exclusivo para o núcleo |
| RNF-20 | Consentimento | Nenhum cookie não essencial antes do consentimento |

---

## 9. Casos de Uso

### UC-01 — Cadastrar empresa e publicar primeira vaga

**Ator:** gestor. **Pré-condição:** e-mail verificado.
**Fluxo:** cria empresa → informa endereço (CEP autocompleta) → contato → escolhe plano/trial → cadastra vaga → revisa → publica → landing page gerada.
**Pós-condição:** vaga publicada, página no ar, link compartilhável.

### UC-02 — Candidatar-se vindo da landing page

**Ator:** visitante. **Pré-condição:** vaga publicada.
**Fluxo:** abre landing → vê vaga → clica em candidatar → cadastro/login com intent → auto-login → retorna → completa perfil mínimo → revisa currículo → envia candidatura.
**Pós-condição:** candidatura registrada, timeline criada, empresa notificada.

### UC-03 — Gerir pipeline

**Ator:** recrutador. **Fluxo:** abre vaga → kanban → move candidato → adiciona nota → agenda entrevista → preenche scorecard → move para proposta.
**Pós-condição:** timeline atualizada, SLA recalculado, notificações enviadas.

### UC-04 — Gerar currículo ATS

**Ator:** candidato. **Fluxo:** escolhe template → seleciona vaga-alvo → sistema analisa → mostra score e sugestões → candidato aplica → exporta PDF/DOCX.
**Pós-condição:** currículo salvo, score atualizado, versão disponível para candidaturas.

### UC-05 — Trocar de empresa

**Ator:** gestor multiempresa. **Fluxo:** clica no seletor → escolhe empresa → backend valida membership → emite novo contexto → dashboard recarrega.
**Pós-condição:** nenhuma informação da empresa anterior visível.

### UC-06 — Moderar vaga denunciada

**Ator:** SuperAdmin. **Fluxo:** abre fila → analisa denúncia → pausa vaga ou mantém → registra decisão → notifica empresa.
**Pós-condição:** decisão auditada, vaga consistente.

### UC-07 — Exportar dados LGPD

**Ator:** candidato. **Fluxo:** solicita exportação → sistema valida identidade → gera pacote → disponibiliza link assinado por 72h.
**Pós-condição:** solicitação concluída e auditada.

### UC-08 — Assinar plano

**Ator:** owner. **Fluxo:** escolhe plano → checkout Asaas → paga → webhook confirma → limites atualizados.
**Pós-condição:** assinatura ativa, fatura emitida.

### UC-09 — Buscar talentos

**Ator:** recrutador. **Fluxo:** aplica filtros → vê perfis autorizados → abre perfil → convida para vaga → candidato aceita.
**Pós-condição:** convite registrado, candidatura criada se aceito.

### UC-10 — Encerrar vaga e contratar

**Ator:** gestor. **Fluxo:** move finalista para proposta → envia → candidato aceita → sistema marca contratado → demais candidatos recebem retorno → vaga fecha.
**Pós-condição:** contratação registrada, métricas atualizadas.

---

## 10. Modelo de permissões (resumo)

| Ação | SuperAdmin | Owner | Admin | Recruiter | Viewer | Candidato |
|---|---|---|---|---|---|---|
| Criar/editar empresa | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Excluir empresa | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Gerir equipe | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Criar/publicar vaga | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Ver candidaturas | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Mover etapa | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Agendar entrevista | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Enviar proposta | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Ver analytics | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Gerir billing | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Editar landing page | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Ver/editar própria conta | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Candidatar-se | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Ver auditoria global | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Moderar conteúdo | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

> Detalhamento completo em [SECURITY.md](SECURITY.md#4-autorização).

---

## 11. Métricas de produto

### 11.1 Norte (North Star)

**Contratações confirmadas por mês via HireBridge.**

Métrica de vaidade evitada: “candidaturas totais”. O valor está em fechar o ciclo.

### 11.2 Empresa

| Métrica | Definição | Meta |
|---|---|---|
| Time to first job | Cadastro → primeira vaga publicada | < 10 min |
| Time to hire | Publicação → contratação | −20% em 6 meses |
| Taxa de triagem em 48h | Candidaturas triadas / total | ≥ 80% |
| Conversão landing → candidatura | Candidaturas / visitas | ≥ 4% |
| Vagas ativas por empresa | Média mensal | ≥ 2 |
| Retenção de empresa (M3) | Empresas ativas no mês 3 | ≥ 75% |

### 11.3 Candidato

| Métrica | Definição | Meta |
|---|---|---|
| Time to first resume | Cadastro → currículo gerado | < 5 min |
| Score ATS médio | Média dos currículos | ≥ 70 |
| Ganho de score | Antes → depois das sugestões | +15 pontos |
| Retorno em 7 dias | Candidatos que voltam | ≥ 50% |
| NPS | Pesquisa in-app | ≥ 40 |

### 11.4 Plataforma

| Métrica | Meta ano 1 |
|---|---|
| MRR | R$ 50 mil |
| Empresas pagantes | 150 |
| Candidatos ativos | 20 mil |
| Churn mensal de empresa | < 3% |
| Custo de IA / receita | < 5% |
| Uptime | ≥ 99,5% |

---

## 12. Princípios de UX

1. **Uma ação primária por tela.**
2. **Estado vazio sempre com próximo passo.**
3. **Formulários longos em etapas, com salvamento automático.**
4. **Nada de jargão:** “candidatura”, “etapa”, “proposta” — não “pipeline stage”.
5. **Feedback imediato:** toda ação tem loading, sucesso ou erro claro.
6. **Destrutivo exige confirmação e explica consequência.**
7. **Acessibilidade:** foco visível, labels, contraste, teclado, leitor de tela.
8. **Mobile-first** no candidato; **desktop-first** no gestor, sem quebrar no mobile.
9. **Privacidade visível:** o candidato sabe quem vê o quê.
10. **IA transparente:** selo “gerado por IA”, botão “revisar” e opção de desfazer.

---

## 13. Fora de escopo

- Payroll, eSocial, benefícios e ponto.
- Vídeo-entrevista nativa e transcrição automática.
- Marketplace de vagas de terceiros.
- Sistema de afiliados.
- App mobile nativo.
- CRM de vendas.
- Educação corporativa.
- Background check.

---

## 14. Documentos relacionados

- [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md)
- [ANALISE_ESPECIFICACAO_HireBridge.md](ANALISE_ESPECIFICACAO_HireBridge.md)
- [ARQUITETURA_HireBridge.md](ARQUITETURA_HireBridge.md)
- [MODELAGEM_BANCO.md](MODELAGEM_BANCO.md)
- [API_REFERENCE.md](API_REFERENCE.md)
- [SECURITY.md](SECURITY.md)
- [IA_E_MATCHING.md](IA_E_MATCHING.md)
- [Proposta_Tela_HireBridge.md](Proposta_Tela_HireBridge.md)
