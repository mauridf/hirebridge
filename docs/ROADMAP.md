# Roadmap — HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Horizonte:** 12 meses (2027) · **Modelo:** B2B + B2C.

---

## 1. Objetivo

Traduzir a estratégia do HireBridge em fases, marcos, entregas e métricas, com portões de decisão claros.

---

## 2. Resumo executivo

```text
2026 Q4       2027 Q1                  Q2                     Q3                  Q4
  │             │                      │                      │                   │
  ├─ Docs ──────┤ Fase 0 + Fase 1      ├─ Fase 2             ├─ Fase 3          ├─ Fase 4
  │             │ Fundação + MVP       │ Beta fechado         │ GA + escala       │ Ecossistema
  │             │                      │                      │                   │
  └─ Decisão ───┴─ 1ª vaga no ar ──────┴─ 50 empresas beta ───┴─ 150 pagantes ────┴─ Enterprise
```

**Meta ano 1:** R$ 50 mil de MRR · 150 empresas pagantes · 20 mil candidatos ativos · churn < 3%.

---

## 3. Timeline

| Fase | Período | Duração | Marco |
|---|---|---|---|
| **Fase 0 — Fundação** | 04/01–15/01/2027 | 2 semanas | Infra, auth, CI/CD, design system |
| **Fase 1 — MVP** | 18/01–26/02/2027 | 6 semanas | Empresa publica vaga e landing; candidato se candidata |
| **Fase 2 — Beta fechado** | 01/03–09/04/2027 | 6 semanas | ATS completo, IA, billing, cockpit |
| **Fase 3 — GA** | 12/04–04/06/2027 | 8 semanas | Busca de talentos, API, LGPD, pentest |
| **Fase 4 — Escala** | 07/06–31/12/2027 | 30 semanas | Integrações, mobile/PWA, enterprise |

> O MVP técnico fecha ao final da Fase 2 (14 semanas). O GA comercial ocorre ao final da Fase 3 (22 semanas).

---

## 4. Fases e marcos

### 4.1 Fase 0 — Fundação (2 semanas)

**Objetivo:** base técnica sólida para não retrabalhar.

**Entregas:**

- Monorepo, CI/CD, ambientes local/staging.
- API .NET 10 + Next.js 16 + PostgreSQL 17.
- Design system (tokens, componentes base).
- Auth (cadastro, login, verificação, reset, MFA admin).
- Observabilidade mínima (logs, Sentry, health).
- Seeds e migrations.
- RLS inicial.

**Marco:** deploy automático em staging com health check verde.

**Go/No-Go:** CI estável por 5 dias; nenhum bloqueio técnico.

### 4.2 Fase 1 — MVP (6 semanas)

**Objetivo:** fluxo ponta a ponta da vaga à candidatura.

**Entregas:**

- Empresa, endereço, contato, equipe, convites, multiempresa.
- Vagas com skills, etapas e triagem.
- Landing page pública com SEO e mapa.
- Perfil do candidato e currículo ATS (geração e score).
- Candidatura com currículo e respostas.
- Pipeline ATS básico.
- Dashboards iniciais.
- Notificações essenciais.

**Marco:** uma empresa real publica uma vaga e recebe uma candidatura real.

**Métrica:** time to first job < 10 min.

**Go/No-Go:** fluxo E2E-01 e E2E-02 verdes; isolamento testado; NPS beta ≥ 30.

### 4.3 Fase 2 — Beta fechado (6 semanas)

**Objetivo:** operação completa e monetização.

**Entregas:**

- Entrevistas, scorecards, propostas e contratação.
- Banco de talentos.
- IA (descrição, perguntas, ATS, resumo, match).
- Dashboards completos (funil, fontes, SLA, time-to-hire).
- Billing Asaas, planos, créditos, faturas.
- Cockpit do SuperAdmin.
- Moderação e feature flags.
- LGPD (exportação/exclusão).
- Perfil público opt-in do candidato.
- 50 empresas beta.

**Marco:** primeira assinatura paga.

**Métrica:** 50 empresas beta; 30% de ativação semanal; NPS ≥ 40.

**Go/No-Go:** pagamento funcionando; churn beta < 5%; nenhum incidente crítico.

### 4.4 Fase 3 — GA (8 semanas)

**Objetivo:** lançar comercialmente com segurança e escala.

**Entregas:**

- Busca de talentos e matching completo.
- API keys e webhooks.
- Domínio próprio (Scale).
- LGPD completo e RIPD.
- Pentest e correções.
- Performance e acessibilidade.
- Onboarding guiado e central de ajuda.
- 10 E2E verdes.

**Marco:** lançamento público.

**Métrica:** 150 empresas pagantes; MRR R$ 50 mil; uptime 99,5%.

**Go/No-Go:** pentest sem crítico; uptime ≥ 99,5% por 30 dias; suporte pronto.

### 4.5 Fase 4 — Escala (30 semanas)

**Objetivo:** crescer e abrir o ecossistema.

**Entregas:**

- Google Calendar/Outlook.
- PWA e notificações push.
- Publicação em LinkedIn/Indeed.
- SSO/SAML e white-label.
- Marketplace de recrutadores (avaliar).
- Benchmark salarial.
- Multi-idioma.
- Expansão LATAM (avaliar).

**Marco:** primeiro contrato Enterprise.

---

## 5. KPIs por fase

| Fase | Empresas | Candidatos | MRR | Ativação | NPS | Uptime |
|---|---|---|---|---|---|---|
| Fase 0 | — | — | — | — | — | — |
| Fase 1 | 10 (design partners) | 200 | — | 40% | ≥ 30 | 99% |
| Fase 2 | 50 (beta) | 2.000 | R$ 10k | 45% | ≥ 40 | 99,5% |
| Fase 3 | 150 | 20.000 | R$ 50k | 50% | ≥ 45 | 99,5% |
| Fase 4 | 400 | 60.000 | R$ 150k | 55% | ≥ 50 | 99,9% |

### 5.1 Métricas de produto

- Time to first job < 10 min.
- Time to first resume < 5 min.
- 80% das candidaturas triadas em 48h.
- Score ATS +15 pontos com sugestões.
- Conversão landing → candidatura ≥ 4%.
- Churn mensal < 3%.

### 5.2 Métricas de negócio

- CAC < R$ 800 (B2B).
- LTV/CAC > 3.
- Payback < 6 meses.
- Margem bruta > 75%.
- Custo de IA < 5% da receita.

---

## 6. Riscos e mitigação

| Risco | Prob. | Impacto | Mitigação | Dono |
|---|---|---|---|---|
| Baixa adoção de empresas | Alta | Alto | Free tier, onboarding, design partners | Produto |
| Baixa confiança de candidatos | Alta | Alto | Privacidade, transparência, sem taxa | Produto |
| Concorrência de grandes | Alta | Médio | Foco PME/consultoria, preço, UX | Estratégia |
| IA cara ou ruim | Média | Alto | Quotas, cache, avaliação, fallback | Engenharia |
| Vazamento de dados | Baixa | Crítico | RLS, pentest, auditoria, LGPD | Segurança |
| Atraso no MVP | Média | Alto | Escopo congelado, weekly review | Engenharia |
| Dependência de Render/OpenAI | Média | Médio | Abstrações, VPS, fallback | Engenharia |
| Inadimplência | Média | Médio | Asaas, dunning, suspensão | Financeiro |
| Complexidade multiempresa | Média | Alto | Contexto explícito, testes | Engenharia |
| Suporte sobrecarregado | Média | Médio | Base de conhecimento, SLA, IA | CS |

---

## 7. Portões de decisão (Go/No-Go)

### Gate 0 → 1

- [ ] CI/CD estável.
- [ ] Auth e RLS testados.
- [ ] Design system aprovado.
- [ ] Staging acessível.

### Gate 1 → 2

- [ ] Fluxo E2E da vaga à candidatura.
- [ ] Landing page indexável.
- [ ] Currículo ATS gerado.
- [ ] Isolamento multiempresa comprovado.
- [ ] 10 empresas design partner.

### Gate 2 → 3

- [ ] ATS completo com entrevista e proposta.
- [ ] Billing funcionando.
- [ ] IA com quotas.
- [ ] Cockpit.
- [ ] 50 empresas beta e NPS ≥ 40.

### Gate 3 → 4

- [ ] Pentest sem crítico.
- [ ] LGPD operacional.
- [ ] Uptime ≥ 99,5% por 30 dias.
- [ ] 150 empresas pagantes.
- [ ] Suporte e SLA definidos.

### Gate 4 → ano 2

- [ ] MRR ≥ R$ 150k.
- [ ] Churn < 2,5%.
- [ ] Enterprise validado.
- [ ] Roadmap de ecossistema aprovado.

---

## 8. Estratégia de produto

### 8.1 Cunha (wedge)

**Landing page + currículo ATS** são a porta de entrada:

- Empresa: “sua página de carreiras no ar em 5 minutos”.
- Candidato: “descubra por que seu currículo não passa”.

Depois, expandir para ATS, entrevistas, analytics e IA.

### 8.2 Segmentos

1. **Consultorias de RH** (multiempresa) — maior disposição a pagar.
2. **PMEs com vagas recorrentes** — volume e simplicidade.
3. **Candidatos em transição** — B2C e efeito de rede.

### 8.3 Canais

- Conteúdo SEO (currículo ATS, vagas por área).
- LinkedIn e comunidades de RH.
- Parcerias com consultorias.
- Indicação de candidatos.
- Product-led growth (free tier).

### 8.4 Pricing

- Free real para aquisição.
- Growth como plano principal.
- Scale para consultorias e empresas maiores.
- Enterprise no ano 2.
- Add-ons de IA e destaque.

### 8.5 Retenção

- Landing page e ATS no dia a dia.
- Relatórios semanais.
- Alertas de SLA.
- Talent pool.
- Onboarding e CS.

---

## 9. Status de execução

| Fase | Status | Observação |
|---|---|---|
| Documentação | ✅ Concluída | v1.0.0 |
| Fase 0 | ⏳ Planejada | Início 04/01/2027 |
| Fase 1 | ⏳ Planejada | — |
| Fase 2 | ⏳ Planejada | — |
| Fase 3 | ⏳ Planejada | — |
| Fase 4 | ⏳ Planejada | — |

---

## 10. Documentos relacionados

- [BACKLOG.md](BACKLOG.md)
- [PLANO_EXECUCAO_HireBridge.md](PLANO_EXECUCAO_HireBridge.md)
- [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md)
- [TEST_PLAN.md](TEST_PLAN.md)
- [DEPLOY.md](DEPLOY.md)
