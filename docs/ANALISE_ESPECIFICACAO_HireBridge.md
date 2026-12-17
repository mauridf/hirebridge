# Análise da Especificação — HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Objetivo:** revisar criticamente o briefing original, registrar decisões, corrigir ambiguidades e definir o que entra no produto.

---

## 1. Veredicto

O briefing está **acima da média** para um produto de recrutamento: define personas, fluxos, dados de empresa, dados de vaga, dashboards e um esboço de módulos. A ideia central — **uma ponte completa entre empresa e candidato, com landing pages, ATS, currículo ATS e IA** — é coerente e tem mercado.

Porém, o briefing tem **lacunas estruturais** que, se não resolvidas, gerariam retrabalho:

1. Não define **multi-tenancy** com precisão (o que é “empresa”, o que é “usuário”, o que é “contexto”).
2. Não define **modelo de negócio** (planos, limites, cobrança, créditos).
3. Não define **permissões** da equipe da empresa (o briefing fala só em “gestor”).
4. Não define **ciclo de vida da vaga e da candidatura** (estados, transições, SLA).
5. Não define **privacidade e LGPD** para dados de candidatos (ponto crítico).
6. Não define **critérios de matching** nem como a IA participa.
7. Não define **landing page**: editor, domínio, SEO, analytics, moderação.
8. Não define **currículo ATS**: templates, score, exportação, tailoring.
9. Não define **o que é “sucesso”** (métricas por persona).
10. Mistura “gestor da vaga” com “dono da empresa” e “recrutador”, que são papéis diferentes.

A documentação a seguir **preserva a visão do briefing** e resolve essas lacunas com decisões explícitas.

---

## 2. O que o briefing acerta (e foi preservado)

| Ponto do briefing | Decisão |
|---|---|
| Três personas principais: gestor, candidato, SuperAdmin | Mantido, com papéis internos adicionais na empresa |
| Gestor pode ter mais de uma empresa | Mantido como **requisito de primeira classe** (contexto ativo) |
| Dados de empresa e vaga detalhados | Mantidos e ampliados (benefícios, PcD, idiomas, etapas, triagem) |
| Dashboard por persona | Mantido, com métricas específicas e período |
| Landing page pública por empresa | Mantido, com SEO, Open Graph, JSON-LD e analytics |
| Candidato vindo da landing page | Mantido com fluxo “intent” preservado após login/cadastro |
| Currículo ATS | Mantido como módulo central, com score e templates |
| Matching candidato ↔ vaga | Mantido, com score explicável |
| IA aplicada ao recrutamento | Mantida com guardrails e revisão humana |
| SuperAdmin com cockpit geral | Mantido e ampliado (receita, risco, moderação, LGPD) |
| Módulos Talent (ATS, Jobs, Recruit, Resume, Profile, Company, Match, AI, Analytics, Interview, Search) | Reorganizados em 17 módulos com códigos estáveis |

---

## 3. Problemas encontrados e decisões

### 3.1 “Empresa” e “usuário” estavam misturados

**Problema:** o briefing diz “cadastrar usuário e empresa” e “gestor ligado à empresa”, mas não define se a empresa é um tenant, um perfil ou uma conta.

**Decisão:**

- `User` é a identidade global (e-mail único).
- `Company` é o **tenant** de dados.
- `CompanyMembership` liga usuário ↔ empresa com um papel (`owner`, `admin`, `recruiter`, `viewer`).
- Todo dado operacional (vaga, candidatura, landing page, métricas) pertence a **uma** empresa.
- O candidato é uma identidade global com perfil próprio; a candidatura é o vínculo com a empresa.
- O SuperAdmin é um `User` com `is_superadmin = true`, sem membership obrigatória.

**Consequência:** o gestor multiempresa troca de contexto; o backend recebe `company_id` no token/contexto e aplica RLS.

### 3.2 “Gestor da vaga” era um papel só

**Problema:** quem cadastra a empresa não é necessariamente quem triagem, entrevista ou vê métricas.

**Decisão:** quatro papéis internos:

| Papel | Pode |
|---|---|
| `owner` | tudo na empresa, inclusive excluir, billing e equipe |
| `admin` | tudo, exceto excluir empresa e trocar titularidade |
| `recruiter` | vagas, candidaturas, entrevistas, talent pool; sem billing/equipe |
| `viewer` | leitura de vagas, candidaturas e relatórios |

> O briefing continua atendido: “gestor da vaga” = `owner` ou `admin` por padrão. `recruiter` e `viewer` são evoluções necessárias para equipes.

### 3.3 A vaga não tinha ciclo de vida

**Problema:** “cadastrar vaga” não diz quando ela é rascunho, publicada, pausada, encerrada ou arquivada, nem o que acontece com candidaturas.

**Decisão:**

```text
draft → published → paused → published
                 ↘ closed → archived
```

- `draft`: só a empresa vê.
- `published`: aparece na landing page e na busca (se pública).
- `paused`: some da busca, mas mantém candidaturas e link direto com aviso.
- `closed`: não aceita novas candidaturas; mantém histórico.
- `archived`: oculta da operação; retida para auditoria.

### 3.4 A candidatura não tinha pipeline

**Problema:** o briefing fala em “se candidatar”, mas não em triagem, entrevista, proposta e contratação.

**Decisão:** pipeline padrão configurável:

```text
Recebida → Triagem → Entrevista RH → Entrevista Técnica → Proposta → Contratado
                                                               ↘ Recusado
                                                               ↘ Desistiu
                                                               ↘ Banco de Talentos
```

Cada etapa tem SLA, responsável e critério de saída. Toda mudança gera evento na timeline.

### 3.5 Falta de modelo de negócio

**Problema:** o briefing é B2B + B2C, mas não diz como cobrar.

**Decisão:** planos e limites documentados em [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md) e [API_REFERENCE.md](API_REFERENCE.md#15-billing). Resumo:

- **Candidato Free** e **Candidato Pro** (R$ 19,90/mês).
- **Company Free**, **Growth** (R$ 299/mês), **Scale** (R$ 899/mês) e **Enterprise** (custom).
- Créditos de IA, vaga em destaque e domínio próprio como add-ons.
- Cobrança via Asaas (PIX, boleto, cartão).

### 3.6 LGPD não estava tratada

**Problema:** o sistema armazena currículo, telefone, endereço, às vezes dados de saúde (PcD) e raça/gênero (opcionais). Isso exige base legal, consentimento, retenção e direitos do titular.

**Decisão:**

- Consentimentos por finalidade (candidatura, talent pool, marketing, analytics).
- Minimização: campos sensíveis opcionais e separados.
- Retenção configurável e anonimização.
- Exportação e exclusão em até 15 dias.
- DPO e canal de privacidade.
- Auditoria de acesso a dados de candidatos.
- Ver [SECURITY.md](SECURITY.md#9-lgpd).

### 3.7 Matching e IA estavam vagos

**Problema:** “match” e “IA” aparecem como ideias, sem definição de como calculam, explicam ou falham.

**Decisão:**

- Matching determinístico + semântico, com pesos e explicação por critério.
- IA generativa apenas como **assistente**: sugere, resume, reescreve; nunca aprova/reprova.
- Atributos protegidos (gênero, raça, idade, deficiência, estado civil, foto) **nunca** entram no score.
- Toda saída de IA é marcada como rascunho e exige revisão humana.
- Ver [IA_E_MATCHING.md](IA_E_MATCHING.md).

### 3.8 Landing page sem governança

**Problema:** “gerar landing page” sem definir moderação, domínio, SEO, acessibilidade e vagas exibidas.

**Decisão:**

- Editor por blocos com dados da empresa e vagas publicadas.
- Slug público único; domínio próprio no Scale.
- SEO técnico (title, description, canonical, OG, JSON-LD).
- Moderação de conteúdo e denúncia de vaga suspeita.
- Analytics de visita → candidatura.
- A página não pode exibir vaga de outra empresa.

### 3.9 Currículo ATS sem critério

**Problema:** “gerar currículo ATS” é um objetivo, não uma especificação.

**Decisão:**

- Templates ATS-safe (uma coluna, sem tabelas/fotos).
- Score em cinco dimensões (parseabilidade, palavras-chave, experiência, formatação, completude).
- Análise por vaga-alvo com sugestões acionáveis.
- Tailoring ético: reorganiza e destaca o que existe; **nunca inventa** experiência.
- Exportação PDF e DOCX; preview fiel; acessibilidade.

### 3.10 O briefing não definia o “depois do login” do candidato vindo da landing page

**Problema:** o candidato clica na vaga, cria conta e... perde o contexto?

**Decisão:** fluxo com `intent` assinado:

```text
Landing page → /vagas/{slug} → CTA "Candidatar-se"
  → se anônimo: /cadastro?intent=<token>&next=/app/vagas/{id}/candidatar
  → cadastro concluído → auto-login → retorna à vaga → candidatura pré-preenchida
  → se já logado: aplica direto (ou completa perfil se faltar dado obrigatório)
```

O `intent` expira em 30 minutos e é vinculado ao e-mail verificado.

---

## 4. O que foi acrescentado (e por quê)

| Adição | Motivo | Fase |
|---|---|---|
| Papéis `admin`, `recruiter`, `viewer` | Equipes reais não são uma pessoa só | MVP |
| Convites de equipe | Escalar sem compartilhar senha | MVP |
| Pipeline configurável + SLA | Medir e cobrar velocidade | MVP |
| Entrevistas com scorecard | Evidência e redução de viés | MVP |
| Propostas com aceite/recusa | Fechar o ciclo até a contratação | MVP |
| Banco de talentos | Aproveitar candidatos não contratados | MVP |
| Perguntas de triagem eliminatórias | Qualificar sem trabalho manual | MVP |
| Benefícios e PcD | Realidade CLT e inclusão | MVP |
| Analytics de funil e fonte | Decisão baseada em dados | MVP |
| Planos, assinatura e créditos | Sustentabilidade do negócio | MVP |
| Moderação de vagas | Evitar fraude e discriminação | MVP |
| Feature flags | Lançar sem quebrar | MVP |
| API keys e webhooks | Integração com clientes Scale | Fase 2 |
| Perfil público de candidato | Módulo `Profile` do briefing | Fase 2 |
| Busca de talentos | Módulo `Search` do briefing | Fase 2 |
| IA de carreira (chat) | Diferencial B2C | Fase 2 |
| Assinatura eletrônica | Fechamento de proposta | Fase 3 |
| SSO/SAML | Enterprise | Fase 3 |
| App mobile | Conveniência | Fase 3 |
| White-label | Parceiros | Fase 3 |

---

## 5. O que foi removido ou adiado

| Item | Decisão | Motivo |
|---|---|---|
| Teste Big Five obrigatório | Fora do MVP | Não é essencial ao fluxo; pode enviesar e afastar candidatos |
| Sistema de afiliados/parceiros | Fase 3 | Complexidade fiscal e de atribuição |
| Créditos para publicar vaga (modelo antigo) | Substituído por assinatura + add-ons | Mais previsível e justo |
| Chat em tempo real | Fase 2 | E-mail + notificações resolvem o MVP |
| Vídeo-entrevista nativa | Fase 3 | Custo de infraestrutura alto |
| Folha de pagamento | Fora de escopo | Não é HRTech de payroll |
| Onboarding pós-contratação | Fase 3 | Outro produto |
| Multi-região | Fase 4 | Complexidade operacional |
| App mobile nativo | Fase 3 | PWA responsivo atende o MVP |

---

## 6. Riscos do produto e mitigações

| Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|
| Vaga com conteúdo discriminatório | Média | Alto | Moderação, denúncia, checklist, IA de linguagem, termos |
| Candidato não confia e não se cadastra | Alta | Alto | Cadastro em 3 passos, preview do valor, LGPD clara, sem taxa |
| Empresa acha “mais um ATS” | Alta | Alto | Landing page + currículo ATS como wedge; onboarding em 10 min |
| IA gera conteúdo ruim ou enviesado | Média | Alto | Guardrails, revisão humana, avaliação, fallback |
| Dados de candidatos vazam | Baixa | Crítico | RLS, criptografia, auditoria, pentest, least privilege |
| Cobrança e inadimplência | Média | Médio | Asaas, dunning, bloqueio suave, trial |
| Matching ruim afasta usuários | Média | Alto | Explicabilidade, feedback, calibração com dados reais |
| Concorrência de grandes (Gupy, Kenoby) | Alta | Médio | Foco em PME/consultoria, preço, landing page + ATS |
| Dependência de Render/OpenAI | Média | Médio | Abstrações, fallback, Ollama local, VPS |
| Complexidade multiempresa | Média | Alto | Contexto explícito, RLS, testes de isolamento |

---

## 7. Decisões de escopo (ADRs de produto)

| ID | Decisão | Alternativa descartada | Consequência |
|---|---|---|---|
| `ADR-P01` | Empresa é o tenant; usuário é global | Usuário pertence a uma empresa | Permite multiempresa e candidato/gestor no mesmo e-mail |
| `ADR-P02` | Candidato pode se candidatar sem currículo pronto, mas com perfil mínimo | Exigir currículo completo | Reduz abandono; completa depois |
| `ADR-P03` | Currículo é gerado a partir do perfil, não editado como documento solto | Editor livre de texto | Mantém consistência e ATS |
| `ADR-P04` | Matching é explicável e determinístico + vetor | Caixa-preta de IA | Confiança e auditabilidade |
| `ADR-P05` | Landing page é por empresa, não por vaga | Uma página por vaga | SEO e identidade; vaga tem página própria |
| `ADR-P06` | Assinatura + créditos, não pagamento por vaga | Crédito avulso | Receita recorrente e previsível |
| `ADR-P07` | Free tier real | Trial apenas | Aquisição e network effect |
| `ADR-P08` | pt-BR primeiro, i18n preparado | Multi-idioma no MVP | Velocidade sem fechar portas |
| `ADR-P09` | SuperAdmin com impersonation somente leitura e auditada | Acesso total silencioso | Confiança e LGPD |
| `ADR-P10` | Dados sensíveis opcionais e separados | Coletar tudo | Minimização e conformidade |

---

## 8. Critérios de sucesso do produto

### 8.1 Empresa

- Criar conta e publicar a primeira vaga em **< 10 minutos**.
- Landing page no ar em **< 5 minutos** após a vaga.
- Reduzir tempo até contratação em **20%** em 6 meses (vs. baseline do cliente).
- 80% das candidaturas com triagem em **48h**.

### 8.2 Candidato

- Criar perfil e gerar currículo em **< 5 minutos**.
- Aumentar o score ATS em **≥ 15 pontos** após usar as sugestões.
- 70% dos candidatos retornam para acompanhar candidaturas.
- NPS ≥ 40.

### 8.3 SuperAdmin

- Visão em tempo real de MRR, empresas ativas, vagas, candidatos e uso de IA.
- Nenhum incidente de isolamento entre empresas.
- 100% das solicitações LGPD dentro do prazo.
- Custo de IA por empresa visível e alertável.

---

## 9. Perguntas em aberto (para validar com usuários)

1. O candidato pagaria por currículo/IA? Qual preço? (hipótese: R$ 19,90/mês)
2. A empresa prefere landing page própria ou embed no site dela? (MVP: própria + iframe futuro)
3. Entrevistas serão majoritariamente remotas? (influencia agenda e link)
4. Consultorias precisam de relatório white-label para o cliente final? (fase 2)
5. Qual o volume médio de vagas por PME? (influencia limites)
6. Há exigência de integração com folha ou eSocial? (fora de escopo)
7. O candidato aceita perfil público? (opt-in, padrão privado)
8. Qual o SLA de suporte por plano? (Free: comunidade; Growth: 24h; Scale: 4h)

---

## 10. Recomendação final

**Construir o MVP com foco no fluxo de ponta a ponta**, não em profundidade de um módulo isolado:

```text
Empresa cria conta → publica vaga → landing page no ar → candidato se cadastra
→ currículo ATS → candidatura → pipeline → entrevista → proposta → contratação
→ dashboard com métricas
```

Esse recorte entrega valor real em **16 semanas** e valida as três hipóteses centrais:

1. Empresas pagam por uma landing page + ATS simples e bonito.
2. Candidatos usam currículo ATS e matching explicável.
3. Consultorias multiempresa são um segmento disposto a pagar mais.

**Não começar** por: app mobile, chat, vídeo, marketplace, white-label ou IA autônoma. Esses itens aumentam custo e risco sem validar o núcleo.

---

## 11. Documentos relacionados

- [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md)
- [documento_HireBridge.md](documento_HireBridge.md)
- [ARQUITETURA_HireBridge.md](ARQUITETURA_HireBridge.md)
- [SECURITY.md](SECURITY.md)
- [ROADMAP.md](ROADMAP.md)
