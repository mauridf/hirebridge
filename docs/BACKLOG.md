# Backlog — HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Método:** épicos → histórias → critérios de aceite · priorização por valor e risco.

---

## 1. Objetivo

Organizar o que construir, em que ordem e com qual critério de aceite. O backlog é vivo: prioridades mudam com aprendizado, mas o **MVP está congelado** até o lançamento.

---

## 2. Prioridades

| Código | Significado | Regra |
|---|---|---|
| **P0** | Bloqueia o MVP | Sem isso, não lança |
| **P1** | Importante para o MVP | Entra se couber; pode ir para 1.1 |
| **P2** | Fase 2 | Após validação |
| **P3** | Fase 3+ | Futuro |

---

## 3. Esforço

| Pontos | Tamanho | Tempo aproximado |
|---|---|---|
| 1 | Trivial | < 2h |
| 2 | Pequeno | 2–4h |
| 3 | Médio | 1 dia |
| 5 | Grande | 2–3 dias |
| 8 | Muito grande | 1 semana |
| 13 | Épico pequeno | 1–2 semanas |

Time de referência: 2 devs full-stack + 1 designer parcial.

---

## 4. Definição de Pronto (DoD)

Uma história está pronta quando:

- [ ] Critérios de aceite atendidos.
- [ ] Testes unitários e de integração.
- [ ] Sem regressão nos testes existentes.
- [ ] Revisão de código aprovada.
- [ ] Validação de autorização e isolamento.
- [ ] Sem PII em logs.
- [ ] Acessibilidade básica (teclado, labels, contraste).
- [ ] Responsivo (mobile e desktop).
- [ ] Analytics/evento quando aplicável.
- [ ] Documentação/API atualizada.
- [ ] Feature flag quando risco.
- [ ] Deploy em staging validado.

---

## 5. Fase 0 — Fundação (semanas 1–2)

### E01 — Fundação e Identidade

| ID | História | P | Pts |
|---|---|---|---|
| US-001 | Como time, quero o repositório monorepo com API, web, worker e docs | P0 | 5 |
| US-002 | Como time, quero CI com build, lint, testes e deploy em staging | P0 | 5 |
| US-003 | Como time, quero design system com tokens e componentes base | P0 | 5 |
| US-004 | Como candidato, quero me cadastrar e verificar meu e-mail | P0 | 5 |
| US-005 | Como usuário, quero entrar e sair com sessão segura | P0 | 5 |
| US-006 | Como usuário, quero recuperar minha senha | P0 | 3 |
| US-007 | Como SuperAdmin, quero MFA obrigatório | P0 | 3 |
| US-008 | Como usuário, quero gerenciar minhas sessões | P1 | 3 |
| US-009 | Como time, quero seed de planos, skills e flags | P0 | 2 |
| US-010 | Como time, quero observabilidade básica (logs, erros, health) | P0 | 3 |

**Aceite US-004:** cadastro valida e-mail único, senha forte, consentimentos; envia e-mail; conta fica `pending_verification` até clicar no link; link expira em 24h.

**Aceite US-005:** login retorna access + refresh; cookie httpOnly; bloqueio após 5 falhas; logout revoga.

---

## 6. Fase 1 — MVP operacional (semanas 3–8)

### E02 — Empresas e multiempresa

| ID | História | P | Pts |
|---|---|---|---|
| US-011 | Como gestor, quero cadastrar minha empresa com endereço e contato | P0 | 8 |
| US-012 | Como gestor, quero que o CEP preencha o endereço | P0 | 3 |
| US-013 | Como gestor, quero ver a empresa no mapa | P0 | 3 |
| US-014 | Como gestor, quero convidar minha equipe | P0 | 5 |
| US-015 | Como membro, quero aceitar convite e definir senha | P0 | 3 |
| US-016 | Como gestor multiempresa, quero trocar de empresa sem misturar dados | P0 | 8 |
| US-017 | Como owner, quero editar dados e logo da empresa | P0 | 5 |
| US-018 | Como admin, quero gerenciar papéis da equipe | P1 | 5 |

**Aceite US-016:** seletor no header; troca emite novo token; todo cache é invalidado; nenhuma tela mostra dados da empresa anterior; teste de isolamento no CI.

### E03 — Vagas

| ID | História | P | Pts |
|---|---|---|---|
| US-019 | Como gestor, quero criar vaga com todos os dados | P0 | 8 |
| US-020 | Como gestor, quero adicionar skills obrigatórias e desejáveis | P0 | 5 |
| US-021 | Como gestor, quero configurar etapas do pipeline | P0 | 5 |
| US-022 | Como gestor, quero adicionar perguntas de triagem | P0 | 5 |
| US-023 | Como gestor, quero publicar, pausar, reabrir e encerrar vaga | P0 | 5 |
| US-024 | Como gestor, quero duplicar uma vaga | P1 | 3 |
| US-025 | Como gestor, quero ver o preview da vaga | P0 | 3 |
| US-026 | Como gestor, quero cadastrar benefícios | P1 | 3 |
| US-027 | Como gestor, quero salvar rascunho automaticamente | P1 | 3 |
| US-028 | Como gestor, quero agendar publicação | P2 | 3 |

**Aceite US-023:** publicação valida campos mínimos; gera URL pública; pausa remove da busca; encerrada não aceita candidatura; tudo auditado.

### E04 — Landing pages

| ID | História | P | Pts |
|---|---|---|---|
| US-029 | Como gestor, quero uma landing page automática da empresa | P0 | 8 |
| US-030 | Como gestor, quero editar headline, sobre, cultura e benefícios | P0 | 5 |
| US-031 | Como gestor, quero publicar/despublicar a página | P0 | 3 |
| US-032 | Como visitante, quero ver vagas e filtrar na landing | P0 | 5 |
| US-033 | Como visitante, quero abrir a vaga e me candidatar | P0 | 5 |
| US-034 | Como gestor, quero SEO e Open Graph configurados | P0 | 5 |
| US-035 | Como gestor, quero analytics de visitas e cliques | P1 | 5 |
| US-036 | Como gestor, quero domínio próprio | P2 | 8 |
| US-037 | Como candidato, quero perfil público opt-in | P1 | 8 |

**Aceite US-029:** página renderiza SSR; exibe somente vagas publicadas da empresa; mapa; JSON-LD; link compartilhável; Lighthouse ≥ 90.

### E05 — Candidato

| ID | História | P | Pts |
|---|---|---|---|
| US-038 | Como candidato, quero completar meus dados pessoais | P0 | 5 |
| US-039 | Como candidato, quero cadastrar experiências | P0 | 5 |
| US-040 | Como candidato, quero cadastrar formação | P0 | 3 |
| US-041 | Como candidato, quero cadastrar skills e idiomas | P0 | 5 |
| US-042 | Como candidato, quero cadastrar certificações e projetos | P1 | 3 |
| US-043 | Como candidato, quero definir preferências de vaga | P0 | 3 |
| US-044 | Como candidato, quero ver a completude do meu perfil | P0 | 3 |
| US-045 | Como candidato, quero controlar a visibilidade do perfil | P0 | 3 |
| US-046 | Como candidato, quero importar meu currículo em PDF/DOCX | P1 | 8 |
| US-047 | Como candidato, quero ver meu dashboard | P0 | 5 |

**Aceite US-038:** CEP autocompleta; validação de telefone; salvamento automático; perfil mínimo de 40% permite candidatura; dados sensíveis opcionais.

### E06 — Currículo ATS

| ID | História | P | Pts |
|---|---|---|---|
| US-048 | Como candidato, quero gerar currículo a partir do perfil | P0 | 8 |
| US-049 | Como candidato, quero escolher template ATS-safe | P0 | 5 |
| US-050 | Como candidato, quero ver preview fiel | P0 | 5 |
| US-051 | Como candidato, quero exportar PDF e DOCX | P0 | 8 |
| US-052 | Como candidato, quero ver meu score ATS | P0 | 5 |
| US-053 | Como candidato, quero receber sugestões acionáveis | P0 | 8 |
| US-054 | Como candidato, quero analisar aderência a uma vaga | P0 | 8 |
| US-055 | Como candidato, quero múltiplos currículos | P1 | 3 |
| US-056 | Como candidato, quero adaptar o currículo sem inventar dados | P1 | 8 |
| US-057 | Como candidato, quero link público do currículo | P2 | 3 |

**Aceite US-052:** score 0–100 com cinco dimensões; relatório explica cada item; sem invenção; PDF extraível.

### E07 — Candidaturas e ATS

| ID | História | P | Pts |
|---|---|---|---|
| US-058 | Como candidato, quero me candidatar com currículo e respostas | P0 | 8 |
| US-059 | Como sistema, quero impedir candidatura duplicada | P0 | 3 |
| US-060 | Como candidato, quero acompanhar minhas candidaturas | P0 | 5 |
| US-061 | Como candidato, quero desistir de uma candidatura | P0 | 3 |
| US-062 | Como recrutador, quero ver candidaturas por vaga | P0 | 5 |
| US-063 | Como recrutador, quero mover candidato entre etapas | P0 | 5 |
| US-064 | Como recrutador, quero reprovar com motivo | P0 | 3 |
| US-065 | Como recrutador, quero adicionar notas internas | P0 | 3 |
| US-066 | Como recrutador, quero ver a timeline | P0 | 3 |
| US-067 | Como recrutador, quero filtrar e ordenar candidatos | P0 | 5 |
| US-068 | Como recrutador, quero um kanban por etapa | P0 | 8 |
| US-069 | Como recrutador, quero exportar candidaturas | P1 | 3 |
| US-070 | Como recrutador, quero banco de talentos | P1 | 5 |

**Aceite US-058:** candidatura cria timeline, notifica empresa, calcula match snapshot, respeita limite e consentimento; retorna `409` se duplicada.

### E08 — Entrevistas e propostas

| ID | História | P | Pts |
|---|---|---|---|
| US-071 | Como recrutador, quero agendar entrevista | P0 | 5 |
| US-072 | Como recrutador, quero cancelar/reagendar | P0 | 3 |
| US-073 | Como entrevistador, quero preencher scorecard | P0 | 5 |
| US-074 | Como recrutador, quero ver feedback consolidado | P0 | 3 |
| US-075 | Como recrutador, quero criar e enviar proposta | P0 | 5 |
| US-076 | Como candidato, quero aceitar ou recusar proposta | P0 | 5 |
| US-077 | Como sistema, quero expirar propostas vencidas | P0 | 2 |
| US-078 | Como gestor, quero marcar contratação | P0 | 3 |
| US-079 | Como time, quero integração com Google Calendar | P2 | 8 |
| US-080 | Como recrutador, quero kit de entrevista por IA | P2 | 5 |

**Aceite US-076:** aceite registra data/IP/hash; move candidatura para `hired`; notifica empresa; proposta não pode ser aceita duas vezes.

---

## 7. Fase 2 — Inteligência e gestão (semanas 9–14)

### E09 — Busca e matching

| ID | História | P | Pts |
|---|---|---|---|
| US-081 | Como visitante, quero buscar vagas com filtros | P0 | 8 |
| US-082 | Como visitante, quero busca textual relevante | P0 | 5 |
| US-083 | Como candidato, quero ver vagas recomendadas | P0 | 8 |
| US-084 | Como recrutador, quero ver candidatos rankeados | P0 | 8 |
| US-085 | Como recrutador, quero entender o score | P0 | 5 |
| US-086 | Como candidato, quero entender meu match | P0 | 5 |
| US-087 | Como recrutador, quero buscar talentos | P1 | 8 |
| US-088 | Como candidato, quero alertas de vagas | P1 | 5 |
| US-089 | Como sistema, quero recalcular matches | P0 | 5 |

### E10 — IA

| ID | História | P | Pts |
|---|---|---|---|
| US-090 | Como gestor, quero gerar descrição de vaga | P0 | 5 |
| US-091 | Como gestor, quero gerar perguntas de triagem | P0 | 3 |
| US-092 | Como candidato, quero analisar currículo com IA | P0 | 5 |
| US-093 | Como recrutador, quero resumo do candidato | P1 | 3 |
| US-094 | Como candidato, quero carta de apresentação | P1 | 3 |
| US-095 | Como time, quero quotas e custos de IA | P0 | 5 |
| US-096 | Como time, quero fallback entre provedores | P0 | 5 |
| US-097 | Como candidato, quero chat de carreira | P2 | 8 |
| US-098 | Como gestor, quero alerta de linguagem enviesada | P2 | 5 |

### E11 — Analytics

| ID | História | P | Pts |
|---|---|---|---|
| US-099 | Como gestor, quero dashboard com funil e fontes | P0 | 8 |
| US-100 | Como gestor, quero métricas por vaga | P0 | 5 |
| US-101 | Como gestor, quero tempo por etapa e time-to-hire | P0 | 5 |
| US-102 | Como candidato, quero dashboard de candidaturas | P0 | 3 |
| US-103 | Como gestor, quero exportar relatório | P1 | 3 |
| US-104 | Como gestor, quero comparar períodos | P1 | 3 |
| US-105 | Como SuperAdmin, quero cockpit | P0 | 8 |

### E12 — Billing

| ID | História | P | Pts |
|---|---|---|---|
| US-106 | Como visitante, quero ver planos | P0 | 3 |
| US-107 | Como owner, quero assinar plano | P0 | 8 |
| US-108 | Como owner, quero ver faturas | P0 | 3 |
| US-109 | Como sistema, quero aplicar limites de plano | P0 | 5 |
| US-110 | Como sistema, quero processar webhook Asaas | P0 | 5 |
| US-111 | Como owner, quero comprar créditos de IA | P1 | 3 |
| US-112 | Como candidato, quero assinar Pro | P1 | 5 |
| US-113 | Como owner, quero cancelar assinatura | P0 | 3 |
| US-114 | Como sistema, quero dunning | P2 | 5 |

### E13 — SuperAdmin

| ID | História | P | Pts |
|---|---|---|---|
| US-115 | Como SuperAdmin, quero cockpit com MRR e uso | P0 | 8 |
| US-116 | Como SuperAdmin, quero gerenciar empresas | P0 | 5 |
| US-117 | Como SuperAdmin, quero gerenciar usuários | P0 | 5 |
| US-118 | Como SuperAdmin, quero moderar vagas | P0 | 5 |
| US-119 | Como SuperAdmin, quero ver uso de IA | P0 | 3 |
| US-120 | Como SuperAdmin, quero auditar ações | P0 | 5 |
| US-121 | Como SuperAdmin, quero feature flags | P1 | 3 |
| US-122 | Como SuperAdmin, quero impersonation read-only | P1 | 5 |
| US-123 | Como SuperAdmin, quero fila de LGPD | P0 | 5 |

---

## 8. Fase 3 — Escala e ecossistema (semanas 15–22)

### E14 — Notificações

| ID | História | P | Pts |
|---|---|---|---|
| US-124 | Como usuário, quero notificações in-app | P0 | 5 |
| US-125 | Como usuário, quero preferências de notificação | P0 | 3 |
| US-126 | Como usuário, quero digest semanal | P2 | 5 |
| US-127 | Como usuário, quero push web | P2 | 5 |

### E15 — Integrações e API

| ID | História | P | Pts |
|---|---|---|---|
| US-128 | Como empresa Scale, quero API keys | P1 | 5 |
| US-129 | Como empresa Scale, quero webhooks | P1 | 5 |
| US-130 | Como empresa, quero importar vagas por CSV | P2 | 5 |
| US-131 | Como empresa, quero integrar Google Calendar | P2 | 8 |
| US-132 | Como empresa, quero publicar no LinkedIn | P3 | 13 |

### E16 — LGPD e segurança

| ID | História | P | Pts |
|---|---|---|---|
| US-133 | Como candidato, quero exportar meus dados | P0 | 5 |
| US-134 | Como candidato, quero excluir minha conta | P0 | 5 |
| US-135 | Como sistema, quero retenção automática | P0 | 5 |
| US-136 | Como DPO, quero registrar solicitações | P0 | 3 |
| US-137 | Como time, quero auditoria imutável | P0 | 5 |
| US-138 | Como time, quero testes de isolamento no CI | P0 | 5 |
| US-139 | Como time, quero pentest antes do GA | P0 | 8 |

### E17 — Qualidade e observabilidade

| ID | História | P | Pts |
|---|---|---|---|
| US-140 | Como time, quero E2E dos 10 fluxos críticos | P0 | 8 |
| US-141 | Como time, quero dashboards de latência e erro | P0 | 5 |
| US-142 | Como time, quero alertas de incidente | P0 | 3 |
| US-143 | Como time, quero testes de performance | P1 | 5 |
| US-144 | Como time, quero acessibilidade validada | P0 | 3 |

### E18 — Lançamento e GTM

| ID | História | P | Pts |
|---|---|---|---|
| US-145 | Como time, quero site institucional e planos | P0 | 5 |
| US-146 | Como time, quero páginas legais | P0 | 3 |
| US-147 | Como time, quero onboarding guiado | P0 | 5 |
| US-148 | Como time, quero tutoriais e ajuda | P1 | 5 |
| US-149 | Como time, quero suporte e SLA | P1 | 3 |
| US-150 | Como time, quero monitorar aquisição e ativação | P0 | 3 |

---

## 9. Fase 4 — Plataforma (ano 2)

- SSO SAML/OIDC.
- White-label.
- App mobile/PWA avançado.
- Marketplace de recrutadores.
- Integração com folha/eSocial.
- Publicação em boards.
- IA de sourcing.
- Benchmark salarial.
- Multi-idioma.
- Multi-região.

---

## 10. Dívidas técnicas e riscos

| Item | Impacto | Ação |
|---|---|---|
| Sem Redis no MVP | Rate limit em memória | Adicionar no Scale |
| Sem RabbitMQ | Throughput limitado | Extrair IA/busca se necessário |
| Render cold start | Latência inicial | Plano pago + health check |
| Sem antivírus dedicado | Upload malicioso | ClamAV no worker |
| Sem e-mail dedicado | Entregabilidade | DKIM/SPF/DMARC |
| Matching sem feedback inicial | Precisão | Calibrar com dados |
| Sem app mobile | Conveniência | PWA primeiro |
| Sem assinatura eletrônica | Fechamento | Fase 3 |

---

## 11. Rituais

| Ritual | Frequência | Duração |
|---|---|---|
| Daily | Diário | 15 min |
| Planning | Semanal | 1h |
| Review | Semanal | 45 min |
| Retro | Quinzenal | 45 min |
| Refinamento | Semanal | 1h |
| Demo | Quinzenal | 30 min |

---

## 12. Critérios de aceite por fase

### Fase 0

- [ ] CI verde.
- [ ] Cadastro/login funcionando.
- [ ] Design system base.
- [ ] Deploy em staging.

### Fase 1

- [ ] Empresa publica vaga e landing no ar.
- [ ] Candidato se cadastra e se candidata.
- [ ] Currículo PDF/DOCX gerado.
- [ ] ATS básico funcionando.
- [ ] Isolamento testado.

### Fase 2

- [ ] Pipeline completo com entrevista e proposta.
- [ ] IA com quotas e fallback.
- [ ] Dashboards de empresa e candidato.
- [ ] Billing com Asaas.
- [ ] Cockpit do SuperAdmin.

### Fase 3

- [ ] Busca de talentos.
- [ ] API e webhooks.
- [ ] LGPD completo.
- [ ] Pentest aprovado.
- [ ] 10 E2E verdes.

### Fase 4

- [ ] Enterprise e SSO.
- [ ] Mobile/PWA.
- [ ] Parcerias e marketplace.

---

## 13. Indicadores

| Indicador | Meta |
|---|---|
| Velocidade | 30–40 pontos/sprint |
| Lead time | < 5 dias |
| Bug escape | < 5% |
| Cobertura | ≥ 75% |
| Uptime staging | ≥ 99% |
| Deploy frequency | 3x/semana |
| MTTR | < 1h |

---

## 14. Documentos relacionados

- [ROADMAP.md](ROADMAP.md)
- [PLANO_EXECUCAO_HireBridge.md](PLANO_EXECUCAO_HireBridge.md)
- [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md)
- [TEST_PLAN.md](TEST_PLAN.md)
