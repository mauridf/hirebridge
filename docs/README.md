# Documentação — HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Última atualização:** 2026-12-11
**Owner:** Sunkanmi Solutions · sunkanmisolutions@gmail.com
**Nome do produto:** **HireBridge** — *“Onde talento e oportunidade se encontram.”*

> **HireBridge** é uma plataforma HRTech SaaS (B2B + B2C) para **cadastrar vagas, atrair candidatos, gerir processos seletivos, gerar currículos compatíveis com ATS e publicar landing pages** de empresas e de profissionais.
>
> Três experiências, um só sistema:
>
> | Persona | O que encontra |
> |---|---|
> | **Empresa / Gestor de Vagas** | Dashboard por empresa, vagas, pipeline ATS, entrevistas, propostas, landing page pública e analytics |
> | **Candidato** | Perfil profissional, currículo ATS, candidaturas, vagas recomendadas, entrevistas e privacidade |
> | **SuperAdmin (Sunkanmi)** | Cockpit geral, empresas, usuários, vagas, receita, IA, moderação, LGPD e auditoria |
>
> Documento mestre de produto: [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md).
> Documento de produto e requisitos: [documento_HireBridge.md](documento_HireBridge.md).
> Decisões e revisão crítica do briefing: [ANALISE_ESPECIFICACAO_HireBridge.md](ANALISE_ESPECIFICACAO_HireBridge.md).

---

## Em uma frase

| Para quem | O que entrega |
|---|---|
| **Gestor de vagas** | Da vaga publicada ao candidato contratado — com página pública, pipeline, entrevistas, proposta e métricas |
| **Candidato** | Um perfil que é encontrado, um currículo que passa no ATS e candidaturas acompanhadas de ponta a ponta |
| **SuperAdmin** | Controle total do negócio: crescimento, receita, uso de IA, qualidade, riscos e conformidade |

---

## O problema que resolve

O mercado de recrutamento está fragmentado:

```text
Vaga no WhatsApp  +  currículo em Word  +  planilha de candidatos  +  e-mail  +  landing page avulsa
        │                    │                      │                    │                 │
        └──────────────── contexto perdido, candidato sem retorno e empresa sem métrica ───┘
```

Consequências típicas:

- A vaga é divulgada, mas não existe uma página pública profissional para convertê-la.
- O candidato envia o mesmo currículo para todas as vagas e é descartado por filtros automáticos.
- O gestor não sabe de onde vêm os candidatos, onde perde oportunidades nem quanto tempo leva para contratar.
- Consultorias que representam várias empresas misturam dados e não conseguem operar com isolamento.
- Ferramentas enterprise são caras, complexas e não falam a realidade da PME brasileira.

**HireBridge** fecha esse ciclo em um único fluxo:

```text
Empresa → Vaga → Landing page pública → Candidato → Currículo ATS → Candidatura
       → Triagem → Entrevista → Proposta → Contratação → Métricas → Próxima vaga melhor
```

---

## Diferenciais

1. **Multiempresa nativa** — um gestor pode representar várias empresas, com troca de contexto e isolamento absoluto de dados.
2. **Landing page pública em minutos** — página de carreiras com SEO, Open Graph, JSON-LD `JobPosting`, mapa e formulário de candidatura.
3. **Currículo ATS com score explicável** — o candidato entende *por que* o currículo pontua pouco e *o que* melhorar, sem inventar experiência.
4. **Matching explicável** — a empresa vê a compatibilidade por critério (skills, experiência, formação, localização, salário), não uma caixa-preta.
5. **IA com guardrails** — gera descrições, perguntas, kits de entrevista e resumos; nunca decide sozinha e nunca usa atributos protegidos.
6. **ATS completo, mas enxuto** — pipeline configurável, entrevistas, scorecards, propostas e talent pool sem a complexidade de um Workday.
7. **LGPD by design** — consentimento, minimização, retenção, exportação e exclusão de dados desde o primeiro dia.
8. **Brasil-first** — pt-BR, CLT/PJ/estágio, CEP/ViaCEP, PIX/boleto/cartão via Asaas e mapa com OpenStreetMap.
9. **Preço acessível** — plano gratuito real para empresa e candidato; crescimento por assinatura e créditos de IA.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | Next.js 16 (App Router) · React 19 · TypeScript 5 · Tailwind 4 · shadcn/ui · TanStack Query |
| Backend | .NET 10 · C# 14 · ASP.NET Core · MediatR · FluentValidation · EF Core 10 |
| Dados | PostgreSQL 17 + pgvector + pg_trgm · Redis 7 (opcional) · MinIO / Cloudflare R2 |
| Assíncrono | Outbox transacional + Hangfire · RabbitMQ apenas em escala |
| IA | OpenAI · fallback Groq · Ollama local · embeddings 1536d |
| Documentos | QuestPDF (PDF) · OpenXML (DOCX) · Gotenberg/Playwright (fallback HTML→PDF) |
| Mapas | Leaflet + OpenStreetMap · Nominatim · ViaCEP / BrasilAPI · Google Maps opcional |
| Pagamentos | Asaas (PIX, boleto, cartão) · Stripe (internacional, fase 3) |
| Observabilidade | Serilog · OpenTelemetry · Seq (local) · Grafana Cloud / Sentry |
| Deploy | Docker · Render (MVP) · GitHub Actions · Caddy em VPS (alternativa) |

---

## Módulos

| Código | Módulo | Responsabilidade |
|---|---|---|
| `IAM` | Identity & Access | Usuários, login, MFA, sessões, consentimentos, contexto ativo |
| `COM` | Companies | Empresas, endereços, equipe, convites, vínculos multiempresa |
| `JOB` | Jobs | Vagas, skills, benefícios, etapas, perguntas de triagem, publicação |
| `PUB` | Public Pages | Landing pages de empresa e perfil público de candidato |
| `CND` | Candidates | Perfil pessoal, experiências, formação, skills, preferências |
| `ATS` | Applications | Candidaturas, pipeline, triagem, notas, talent pool |
| `ITV` | Interviews & Offers | Entrevistas, scorecards, propostas e contratação |
| `RSM` | Resumes | Currículos ATS, templates, score, tailoring e exportação |
| `MTC` | Matching | Compatibilidade explicável candidato ↔ vaga |
| `SRC` | Search | Busca de vagas, empresas e talentos |
| `AI` | AI Copilot | Geração assistida, resumos, análises e chat de carreira |
| `ANA` | Analytics | Dashboards, funis, métricas operacionais e executivas |
| `BIL` | Billing | Planos, assinaturas, faturas, créditos e webhooks |
| `ADM` | Administration | Cockpit do SuperAdmin, moderação, feature flags e saúde |
| `NTF` | Notifications | Notificações in-app, e-mail, preferências e digest |
| `INT` | Integrations | Webhooks, API keys, arquivos, geocoding, e-mail |
| `AUD` | Audit & LGPD | Auditoria imutável, solicitações LGPD e retenção |

### Mapa dos módulos originais

| Módulo do briefing | Onde vive no HireBridge |
|---|---|
| `Talent · ATS` | `ATS` + `ITV` (pipeline, entrevistas e propostas) |
| `Talent · Jobs` | `JOB` (vagas, skills, etapas e publicação) |
| `Talent · Recruit` | `ATS` + `CND` (candidaturas, talent pool e perfil) |
| `Talent · Resume` | `RSM` (currículo ATS, score e exportação) |
| `Talent · Profile` | `PUB` + `CND` (perfil público opt-in do candidato) |
| `Talent · Company` | `PUB` + `COM` (landing page e dados da empresa) |
| `Talent · Match` | `MTC` (score explicável e ranking) |
| `Talent · AI` | `AI` (geração, análise, resumo e chat) |
| `Talent · Analytics` | `ANA` (dashboards, funil e relatórios) |
| `Talent · Interview` | `ITV` (agenda, scorecard e feedback) |
| `Talent · Search` | `SRC` (vagas, empresas e talentos) |

---

## Comece por aqui

| Preciso de… | Documento |
|---|---|
| Entender nome, marca e posicionamento | [MARCA_E_IDENTIDADE.md](MARCA_E_IDENTIDADE.md) |
| Saber o que mudou no briefing e por quê | [ANALISE_ESPECIFICACAO_HireBridge.md](ANALISE_ESPECIFICACAO_HireBridge.md) |
| Visão, personas, requisitos e regras de negócio | [documento_HireBridge.md](documento_HireBridge.md) |
| Especificação mestre (SSOT de produto) | [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md) |
| Arquitetura, módulos, eventos e ADRs | [ARQUITETURA_HireBridge.md](ARQUITETURA_HireBridge.md) |
| Tabelas, DDL, índices e RLS | [MODELAGEM_BANCO.md](MODELAGEM_BANCO.md) |
| Endpoints, contratos e erros | [API_REFERENCE.md](API_REFERENCE.md) |
| Segurança, LGPD e matriz de permissões | [SECURITY.md](SECURITY.md) |
| IA, matching e currículo ATS em detalhe | [IA_E_MATCHING.md](IA_E_MATCHING.md) |
| Testes, cobertura e E2E | [TEST_PLAN.md](TEST_PLAN.md) |
| O que construir e em que ordem | [BACKLOG.md](BACKLOG.md) · [ROADMAP.md](ROADMAP.md) · [PLANO_EXECUCAO_HireBridge.md](PLANO_EXECUCAO_HireBridge.md) |
| Telas, navegação e fluxos de UI | [Proposta_Tela_HireBridge.md](Proposta_Tela_HireBridge.md) |
| Deploy, backup e rollback | [DEPLOY.md](DEPLOY.md) |
| Como usar no dia a dia | [GUIA_USO_HIREBRIDGE.md](GUIA_USO_HIREBRIDGE.md) |

---

## Índice completo

### Produto e estratégia

| Documento | Conteúdo |
|---|---|
| [MARCA_E_IDENTIDADE.md](MARCA_E_IDENTIDADE.md) | Nome, tagline, posicionamento, identidade visual, tom de voz e domínios |
| [ANALISE_ESPECIFICACAO_HireBridge.md](ANALISE_ESPECIFICACAO_HireBridge.md) | Revisão crítica do briefing, decisões, lacunas e riscos |
| [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md) | Especificação mestre (SSOT de produto, 44 seções) |
| [documento_HireBridge.md](documento_HireBridge.md) | Personas, requisitos `RF-*`, regras `RN-*`, casos de uso e métricas |
| [BACKLOG.md](BACKLOG.md) | Épicos, histórias, prioridades, estimativas e DoD |
| [ROADMAP.md](ROADMAP.md) | Fases, marcos, KPIs, riscos e go/no-go |
| [PLANO_EXECUCAO_HireBridge.md](PLANO_EXECUCAO_HireBridge.md) | Etapas E01–E24, critérios de aceite e commits |

### Engenharia

| Documento | Conteúdo |
|---|---|
| [ARQUITETURA_HireBridge.md](ARQUITETURA_HireBridge.md) | C4, monólito modular, DDD, CQRS, eventos, multi-tenancy, IA e ADRs |
| [MODELAGEM_BANCO.md](MODELAGEM_BANCO.md) | ER, DDL por schema, índices, pgvector, RLS e retenção |
| [API_REFERENCE.md](API_REFERENCE.md) | Endpoints, auth, paginação, erros, webhooks e exemplos |
| [SECURITY.md](SECURITY.md) | Modelo de ameaças, AuthN/AuthZ, isolamento, LGPD, auditoria e incidentes |
| [IA_E_MATCHING.md](IA_E_MATCHING.md) | Arquitetura de IA, prompts, matching, ATS score, avaliação e custos |
| [TEST_PLAN.md](TEST_PLAN.md) | Pirâmide, casos críticos, IDOR, performance, a11y e CI |

### Operação e uso

| Documento | Conteúdo |
|---|---|
| [DEPLOY.md](DEPLOY.md) | Ambientes, Docker, Render/VPS, CI/CD, backup e rollback |
| [GUIA_USO_HIREBRIDGE.md](GUIA_USO_HIREBRIDGE.md) | Jornadas por persona, comandos rápidos e FAQ |
| [Proposta_Tela_HireBridge.md](Proposta_Tela_HireBridge.md) | Design system e catálogo de 101 telas com rota, role e endpoint |
| [CONFORMIDADE_HIREBRIDGE.md](CONFORMIDADE_HIREBRIDGE.md) | Auditoria de conformidade backend/frontend/docs/protótipos, o que foi implementado e pendências |
| [openapi.yaml](openapi.yaml) | Contrato OpenAPI 3.0 dos fluxos críticos (geração de clientes e mocks) |
| [README.md](README.md) | Este índice |

---

## Convenções da documentação

- **SSOT de produto:** [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md). Os demais documentos derivam dela.
- **Requisitos:** `RF-<MÓDULO>-NNN` (ex.: `RF-JOB-012`).
- **Regras de negócio:** `RN-NNN`.
- **Não funcionais:** `RNF-NN`.
- **Arquitetura:** `ARQ-NNN`; **segurança:** `SEC-NNN`; **dados:** `DAT-NNN`; **IA:** `IA-NNN`.
- **Status:** ✅ previsto no MVP · 🟡 fase 2 · ❌ fora de escopo · ⚠️ decisão que exige atenção.
- **Idioma:** produto e documentação em pt-BR; código, tabelas e identificadores em inglês.
- **Diagramas:** Mermaid sempre que houver fluxo, modelo, sequência ou estado.
- **Datas:** ISO 8601 (`YYYY-MM-DD`); valores em BRL; fuso `America/Sao_Paulo`.

---

## Escopo do MVP (resumo)

**Entra no MVP:**

- Cadastro/login de candidato, gestor e SuperAdmin; verificação de e-mail; recuperação de senha; MFA para admin.
- Empresa com endereço, contato, logo, equipe e convites.
- Gestor multiempresa com seletor de contexto e isolamento por empresa.
- Vagas completas: descrição, requisitos, skills, formação, modelo de trabalho, período, contrato, salário, localização, perguntas de triagem e etapas.
- Landing page pública por empresa com vagas publicadas, SEO, mapa e CTA de candidatura.
- Perfil de candidato com dados pessoais, experiências, formação, skills, idiomas, certificações e preferências.
- Perfil público opt-in do candidato com link compartilhável (módulo `Profile`).
- Currículo ATS com templates, score, análise e exportação PDF/DOCX.
- Candidatura com currículo, carta opcional, perguntas de triagem e acompanhamento.
- Pipeline ATS com etapas configuráveis, timeline, notas e talent pool.
- Entrevistas com agenda, scorecard e feedback; proposta com aceite/recusa.
- Dashboards de empresa, candidato e SuperAdmin.
- Notificações in-app e e-mail transacional.
- Analytics essencial: funil, fontes, tempo por etapa, tempo até contratação.
- Planos, assinatura, créditos de IA e cobrança via Asaas.
- Auditoria, LGPD (exportação/exclusão), moderação e feature flags.

**Fica para depois:**

- App mobile nativo, chat em tempo real, videoconferência nativa, assinatura eletrônica de proposta, marketplace de recrutadores, white-label completo, SSO SAML, multi-região, folha de pagamento e onboarding pós-contratação.

---

## Licença

Código e documentação **proprietários** da Sunkanmi Solutions. Todos os direitos reservados.
