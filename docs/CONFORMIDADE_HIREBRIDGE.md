# Conformidade HireBridge — Backend, Frontend, Documentação e Protótipos

**Data:** 2026-12-29 · **Escopo:** auditoria completa de `src/` (backend .NET 10), `web/` (Next.js 16) contra `docs/` (documentação mestra) e contra os protótipos HTML em `docs/prototypes/` (origem: `C:\Projetos\Documentos\HireBridge\stitch_hirebridge_saas_web_prototypes`).

> Este documento consolida: (1) o que estava aderente, (2) o que foi implementado além da documentação, (3) o que faltava no backend e no frontend, (4) a conformidade tela a tela com os protótipos, (5) o que foi implementado nesta rodada (com caminhos de arquivo) e (6) as pendências remanescentes priorizadas.

---

## 1. Resumo executivo

| Dimensão | Situação encontrada | Situação após esta rodada |
|---|---|---|
| Backend — núcleo | Auth, empresas, vagas, candidaturas, pipeline, entrevistas, propostas, currículo (geração/ATS), IA (8 casos), analytics, notificações, LGPD, admin parcial | Mantido e corrigido |
| Backend — lacunas | Sem endpoints de equipe/convites, saved jobs, alertas, página do candidato, perfil público, integrações, API keys, webhooks, assinatura/faturas/uso/dados fiscais, exports analíticos, admin CRUD, download de currículo | **Implementado** (≈ 80 novos endpoints + 6 tabelas novas) |
| Backend — bugs críticos | Rotas duplicadas (`/search/jobs`, `/jobs/{id}/stats`), cockpit sem `SuperAdmin`, MFA setup aceitando `userId` arbitrário, dashboard da empresa com zeros, jobs públicos ignorando slug da empresa, refresh token nunca devolvido ao cliente | **Corrigido** |
| Frontend — auth | `apiFetch` não enviava `Authorization` (todas as telas autenticadas quebravam); refresh BFF simulado sem token real | **Corrigido** (Bearer automático + refresh token rotativo em cookie httpOnly) |
| Frontend — área SuperAdmin (D01–D20) | **0 de 20 telas** | **Implementada** (22 rotas) |
| Frontend — públicas | Faltavam P05–P12 + 404; rota `/` duplicada | **Implementado** |
| Frontend — candidato | 1 conforme, 9 parciais, 5 divergentes/stubs, 2 ausentes | **Conforme com ressalvas** (editor de currículo simplificado) |
| Frontend — empresa | 5 conformes, 18 parciais, 10 divergentes, 5 ausentes; mocks/localStorage; links 404 | **Conforme com ressalvas** (checkout/pro-rata e alguns detalhes permanecem) |
| Documentação | `docs/` sem README, Proposta de Telas, Guia de Uso, Marca e OpenAPI; endpoints extras não documentados | **Sincronizada** (arquivos copiados, `API_REFERENCE.md` e `MASTER_SPECIFICATION` atualizados) |

Validação executada ao final: `dotnet build HireBridge.slnx` (0 erros/0 avisos), `dotnet test` unitários (41/41), `pnpm typecheck` (0 erros), `pnpm lint` (0 erros), `pnpm test` (2/2), `pnpm build` (sucesso, todas as rotas geradas).

**CI/CD (`.github/workflows/`):** o gate de cobertura mescla os relatórios Cobertura dos três projetos de teste com ReportGenerator antes do CodeCoverageSummary (linha ≥ 75% — atual 83,9%; branches ≥ 8% — baseline atual 10,1%, em evolução). O job `security` usa `.gitleaks.toml`, com allowlist restrita ao `.env.example` (chaves de desenvolvimento local) e ao exemplo de `Idempotency-Key` da documentação. Os testes E2E foram consolidados em `playwright.yml`; os cenários autenticados da empresa são ignorados quando `E2E_EMAIL`, `E2E_PASSWORD` e `E2E_COMPANY_ID` não estão configurados. O `contract.yml` sobe PostgreSQL 17 (pgvector), aplica extensões/schemas, migrations, scripts de RLS/busca/performance, gera chaves JWT RS256 e MFA efêmeras e executa Schemathesis (`--checks not_a_server_error`) sobre as 237 operações do OpenAPI. O `deploy.yml` valida os secrets do environment `production` em um job `preflight` e ignora o deploy com aviso explícito quando ausentes. Correções de robustez decorrentes do contrato: `BadHttpRequestException` → 400 (em vez de 500), payload inválido no webhook Asaas → 400, comandos de auth sem corpo (`forgot-password`, `verify-email`, `refresh`, `logout`) → 422, página negativa na busca → clamp, bytes NUL (`\0`) removidos globalmente por middleware (`NulSanitizationMiddleware`) de query string, route values e corpo JSON antes dos endpoints — o PostgreSQL rejeita 0x00 (erro 22021) — além da sanitização pontual em buscas/autocomplete; cancelamento do cliente (`OperationCanceledException`) tratado sem responder 500 (status 499), `page` limitada a 10.000 e cálculo de `OFFSET` em `long` (evita overflow de int/OFFSET negativo), papel inválido no convite retorna 422 em vez de exceção, chave JWT privada efêmera gerada em PKCS#8 (`openssl pkcs8 -topk8 -nocrypt`) compatível com `ImportPkcs8PrivateKey`. Validação local do contrato: 10.459 casos em fuzzing focado nos endpoints públicos + 18.459 casos no run completo, 0 falhas.

---

## 2. Backend

### 2.1 Em conformidade com a documentação (já existia)

- **IAM**: cadastro candidato/empresa, login com bloqueio progressivo, refresh/logout, verificação de e-mail, recuperação/redefinição de senha, MFA TOTP, troca de contexto multiempresa, aceite de convite.
- **Empresas**: criação, listagem por usuário, detalhe, atualização, endereços (criação), convite de membro, dashboard.
- **Vagas**: CRUD, localização, skills, benefícios, etapas, perguntas de triagem, publicar/pausar/retomar/encerrar/duplicar, stats, busca pública.
- **Landing page**: obter/upsert, publicar/despublicar, versões; página pública da empresa com vagas e vagas similares; CEP/ViaCEP.
- **Candidato**: perfil, experiências, formação, skills, idiomas, certificações, projetos, preferências, completude, visibilidade, dashboard (email transacional via Resend/Stub; notificações in-app; preferências de notificação).
- **ATS**: candidatura com resposta a triagem, timeline, notas internas, mover etapa, reprovar, desistir, contratar, bulk move, export CSV, pipeline, talent pool interno, entrevista (agendar/reagendar/cancelar/concluir/feedback), proposta (criar/enviar/aceitar/recusar/cancelar).
- **Currículo**: templates, CRUD, geração PDF/DOCX (QuestPDF/OpenXML), análise ATS em 5 dimensões, tailoring.
- **Matching e busca**: busca de vagas/talentos, matches por vaga/candidato, recálculo.
- **IA**: job description, screening questions, resume analysis, match explanation, candidate summary, interview kit, cover letter, bias check, usage; roteador OpenAI→Groq→Ollama, quotas, PII redaction, validação de saída.
- **Analytics**: overview, funil, fontes, time-to-hire, por vaga, cockpit (com dados reais).
- **Billing**: planos (seed Free/Growth/Scale/Candidato Free/Pro), checkout Asaas, webhook Asaas com idempotência por `event_id`.
- **Admin**: auditoria, feature flags, moderação (listar/resolver), LGPD (listar/processar), status de empresa/usuário.
- **LGPD**: exportação de dados (JSON/PDF), solicitação de exclusão/anonimização, consentimentos, job de retenção.
- **Worker**: expiração de propostas, retenção, agregação diária, partições, SLA.

### 2.2 Implementado além da documentação

- **Endpoints extras já existentes**: `PATCH /candidates/me/visibility`, `PUT /candidates/me/candidate-preferences`, `POST /candidates/me/recalculate-completeness`, `GET /jobs/{jobId}/pipeline`, `GET /jobs/{jobId}/applications`, `POST /jobs/{jobId}/applications/bulk-move`, `GET /jobs/{jobId}/applications/export`, `PUT /jobs/{id}/location`, `GET /companies/{companyId}/talent-pool`, `GET /candidates/me/export`, `GET /candidates/me/resumes`.
- **Novos nesta rodada** (documentados em `API_REFERENCE.md` §27):
  - Conta/sessões: `GET/PATCH /me`, `PATCH /me/password`, `GET/DELETE /auth/sessions[/{id}]`, `POST /auth/logout-all`, `POST /auth/resend-verification`, `POST /auth/mfa/disable`, `GET/PUT /me/notification-preferences`.
  - Candidato: saved jobs (`GET/POST/DELETE /candidates/me/saved-jobs[/{jobId}]`), alertas (`GET/POST/PATCH/DELETE /candidates/me/job-alerts`), matches/recomendações (`GET /candidates/me/matches`, `GET /candidates/me/recommendations`), página pública (`GET/PUT /candidates/me/page`, `POST .../publish|unpublish`, `GET /public/candidates/{slug}`).
  - Empresa: membros e convites (`GET/PATCH/DELETE /companies/{id}/members`, `GET/DELETE /companies/{id}/invitations`, `POST .../resend`), endereços (`GET/DELETE /companies/{id}/addresses`), integrações (`GET /companies/{id}/integrations`, `POST .../{kind}/connect|disconnect`, `POST .../sync`), API keys (`GET/POST/DELETE /companies/{id}/api-keys`), webhooks (`GET/POST /companies/{id}/webhooks`, `PATCH/DELETE /webhooks/{id}`, `POST .../test`, `GET .../deliveries`, `POST .../replay`), preferências de notificação e política LGPD da empresa (`GET/PUT /companies/{id}/notification-preferences`, `GET/PATCH /companies/{id}/lgpd-policy`), domínio próprio (`POST/DELETE /companies/{id}/page/domain`), exports analíticos (`POST /companies/{id}/analytics/export`, `GET /analytics/export/{id}`, `GET /analytics/export/{id}/download`, `GET /companies/{id}/analytics/exports`), talent pool público (`POST /public/companies/{slug}/talent-pool`), autocomplete de localidades real.
  - Billing: `GET /companies/{id}/subscription`, `GET /companies/{id}/usage`, `POST .../cancel|reactivate`, `GET /companies/{id}/invoices`, `GET /invoices/{id}`, `GET/PATCH /companies/{id}/fiscal-data`; checkout usando o preço real do plano (não mais R$ 299 fixo).
  - Currículos: `GET /resumes/{id}/download?format=pdf|docx`, `POST /resumes/{id}/duplicate`, `GET /applications/{applicationId}/resume`.
  - Admin: `GET /admin/overview`, `GET /admin/metrics`, CRUD/consultas de empresas, usuários, vagas (moderação), candidaturas, planos, assinaturas, faturas, uso de IA, settings, saúde e criação de caso de moderação.
  - Detalhes enriquecidos: `GET /applications/{id}` retorna `candidateName/Email/Headline/Summary/City/State`, `jobTitle`, `resumeId`, `resumeName`; `GET /jobs/{id}` retorna `stages` e `screeningQuestions`; matches/recomendações retornam `jobSlug`.

### 2.3 Correções de conformidade/segurança

| Item | Antes | Depois |
|---|---|---|
| `GET /api/v1/search/jobs` | Mapeado 2x (Search + Matching) | Apenas em `SearchEndpoints.cs` |
| `GET /api/v1/jobs/{id}/stats` | Mapeado 2x (Job + Pipeline) | Apenas em `PipelineEndpoints.cs` (DTO completo) |
| `GET /api/v1/admin/cockpit` | `RequireAuthorization()` simples | `RequireAuthorization("SuperAdmin")` |
| `POST /api/v1/auth/mfa/setup` | `userId` vindo da requisição | Derivado do claim `sub` |
| `GET /public/companies/{slug}/jobs` | Ignorava o slug | Filtra vagas publicadas da empresa |
| `GET /companies/{id}/dashboard` | Zeros fixos | Agregações reais + limite de IA do plano |
| `GET /candidates/me/dashboard` | `profileViews=0`, recomendações vazias | Views da página pública + top matches |
| `GET /notifications/preferences` | `[]` fixo | Preferências reais do usuário |
| Refresh token | Criado no backend mas não retornado | Retornado no login/MFA e rotacionado no BFF |
| Checkout Asaas | Valor fixo R$ 299,00 | Preço do plano/ciclo |
| `GET /public/locations/autocomplete` | `[]` | Cidades reais de endereços/vagas |

### 2.4 Ainda faltante no backend (pendências)

- **Importação de currículo PDF/DOCX** (`POST /candidates/me/resume-import`): extração de texto e revisão não implementadas (frontend agora cria currículo a partir do perfil de forma honesta).
- **Uploads/arquivos** (`/uploads/intent`, storage R2/MinIO, URLs assinadas, avatar/logo): inexistente.
- **Outbox transacional / dispatcher de webhooks**: webhooks são CRUD + teste/replay registrados em tabela; entrega HTTP real em eventos de domínio e job `ProcessWebhook` não existem.
- **Autenticação por API key** nas rotas públicas: chaves são geradas/revogadas (hash SHA-256), mas não há middleware de autenticação por `X-API-Key`.
- **Jobs do worker**: `RecalculateMatches` (stub), `SlaOverdue` (só loga), `SendDigest`, `ExpireJobs`, `GenerateSitemap`, `SyncBilling`, `ScanUploads`, `CleanIdempotencyKeys` ausentes/parciais.
- **Analytics**: exportação gera CSV síncrono (formatos `pdf`/`xlsx` servem CSV com o nome solicitado); sem diversidade/benchmark, sem `jobId`/`groupBy` nos endpoints, `GetPlatformMetricsSeriesAsync` vazio (overview calcula série própria).
- **Billing**: compra de créditos de IA, assinatura Pro do candidato, dunning, validação criptográfica do webhook Asaas, `paymentMethod` da assinatura é mock (`Visa •••• 4242`), número de fatura/NF-e sintéticos.
- **IA**: `POST /ai/career-chat`, `POST /ai/resume-tailor`, artefatos/feedback de IA não expostos.
- **Admin**: impersonation read-only, reset de senha de usuário, comunicações, papéis/permissões granulares (Hiring Manager), feature flag create.
- **Contratos transversais**: envelope `{ data, meta: { requestId, traceId } }` não é aplicado integralmente; `Idempotency-Key`, rate limiting e `X-Request-Id` ausentes.
- **Perfil público do candidato / currículo**: `POST /resumes/{id}/publish` (link público de currículo) não implementado; apenas perfil público `/p/{slug}`.
- **Talent pool público**: cria usuário `pending_verification` com senha inutilizável (não há fluxo de "definir senha" a partir do talent pool).

---

## 3. Frontend × Protótipos

### 3.1 Público (P01–P12)

| Tela | Rota | Status anterior | Status após esta rodada |
|---|---|---|---|
| P01 Home | `/` | Parcial (rota `/` duplicada) | **Conforme** (duplicidade removida) |
| P02 Busca de vagas | `/vagas` | Parcial (sem PcD/paginação) | **Conforme** |
| P03 Detalhe da vaga | `/vagas/[slug]` | Parcial (botões mortos, CTA 404) | **Conforme** |
| P04 Landing da empresa | `/empresas/[slug]` | Parcial (benefícios hardcoded) | **Conforme** |
| P05 Planos | `/planos` | Ausente | **Conforme** |
| P06 Privacidade | `/legal/privacidade` | Ausente | **Conforme** |
| P07 Termos | `/legal/termos` | Ausente | **Conforme** |
| P08 Perfil público | `/p/[slug]` | Ausente | **Conforme** |
| P09 Ajuda | `/ajuda` | Ausente | **Conforme** |
| P10 Contato | `/contato` | Ausente | **Conforme** (mailto assistido — sem endpoint de contato) |
| P11 404 | `not-found` | Ausente | **Conforme** |
| P12 Vaga encerrada | `/vagas/[slug]/encerrada` | Ausente | **Conforme** |

### 3.2 Auth (A01–A10)

| Tela | Status anterior | Status após esta rodada |
|---|---|---|
| A01 Entrar | Conforme | **Conforme** (redirect pós-login funcional) |
| A02 Cadastro candidato | Parcial (passos 2–3 ausentes) | **Parcial** (passo único; envia e-mail para verificação) |
| A03 Cadastro empresa | Divergente (etapas 2–4 ausentes) | **Parcial** (campos Segmento/Porte/CEP e etapas Plano/Vaga não existem no backend) |
| A04 Recuperar senha | Conforme | **Conforme** |
| A05 Redefinir senha | Conforme | **Conforme** |
| A06 Verificar e-mail | Divergente (reenvio fake) | **Conforme** (reenvio real) |
| A07 Aceitar convite | Parcial | **Parcial** (não exibe empresa/cargo/e-mail do convite — sem endpoint de preview) |
| A08 Selecionar empresa | Parcial (redirect 404) | **Conforme** (redirect para `/empresa/{id}/inicio`) |
| A09 MFA | Parcial (timer fixo) | **Parcial** (timer real; `trustBrowser` não suportado pela API) |
| A10 Selecionar perfil | Ausente | **Ausente** (P1) |

### 3.3 Candidato (C01–C26)

| Tela | Status anterior | Status após esta rodada |
|---|---|---|
| C01 Dashboard | Parcial (valores fixos) | **Conforme** (dashboard real + recentes + recomendadas) |
| C02 Perfil | Parcial | **Conforme** (todos os campos, pretensão persistida) |
| C03 Experiências | Parcial (editar desabilitado) | **Conforme** |
| C04 Formação | Parcial (sem certificações) | **Conforme** (edição + certificações) |
| C05 Skills e idiomas | Conforme | **Conforme** |
| C06 Preferências | Parcial | **Conforme** (labels pt-BR, descartar funcional) |
| C07 Privacidade do perfil | Ausente | **Conforme** (`/app/perfil/privacidade`) |
| C08 Meus currículos | Conforme | **Conforme** |
| C09 Novo currículo | Parcial | **Conforme** (vaga-alvo, começar em branco, nome real) |
| C10 Editor | Divergente (só resumo) | **Parcial** (exportar PDF, preview real; edição limitada a título/resumo) |
| C11 ATS | Parcial | **Conforme** (palavras-chave, vaga-alvo, análise automática) |
| C12 Preview/PDF | Parcial (sem download) | **Conforme** (download real PDF/DOCX) |
| C13 Importar currículo | Divergente (mock) | **Parcial** (fluxo honesto; extração automática não implementada) |
| C14 Minhas candidaturas | Parcial | **Conforme** |
| C15 Detalhe candidatura | Divergente (withdraw quebrado) | **Conforme** |
| C16 Vagas salvas | Parcial (link errado) | **Conforme** |
| C17 Recomendadas | Parcial | **Conforme** (salvar funcional, links corretos) |
| C18 Matches | Parcial | **Conforme** |
| C19 Alertas | Parcial | **Conforme** |
| C20 Entrevistas | Parcial | **Conforme** (botões mortos removidos) |
| C21 Propostas | Parcial | **Conforme** (PDF desabilitado com explicação) |
| C22 Proposta detalhe | Conforme | **Conforme** |
| C23 Perfil público | Parcial (link 404) | **Conforme** |
| C24 Privacidade LGPD | Conforme | **Conforme** |
| C25 Configurações | Parcial | **Conforme** (sessões reais, 2FA, excluir conta, pausar perfil) |
| C26 Ajuda | Divergente (stub) | **Conforme** (FAQ contextual) |

### 3.4 Empresa (E01–E34) — rotas `/empresa/[companyId]/...`

| Tela | Status anterior | Status após esta rodada |
|---|---|---|
| E01 Dashboard | Conforme | **Conforme** (Nova vaga, funil traduzido) |
| E02 Selecionar empresa | Parcial | **Conforme** |
| E03 Vagas | Parcial | **Conforme** (filtro Pausadas, local real) |
| E04 Nova vaga | Parcial (dados hardcoded) | **Conforme** |
| E05 Editar vaga | Ausente | **Conforme** |
| E06 Preview | Parcial | **Conforme** |
| E07 Pipeline | Parcial | **Conforme** (Kanban/Lista funcional) |
| E08 Candidatos da vaga | Placeholder | **Conforme** |
| E09 Configurações da vaga | Divergente (hardcoded) | **Conforme** (etapas/perguntas reais) |
| E10 Métricas | Parcial | **Conforme** |
| E11 Banco de talentos | Parcial | **Parcial** (filtros avançados/convite a vaga ausentes; CSV real) |
| E12 Perfil do candidato (empresa) | Ausente | **Conforme** (unificado em E13 — candidatura/perfil completo com dados reais) |
| E13 Candidatura | Divergente | **Conforme** (nome real, match estruturado, agendar entrevista, download currículo autenticado) |
| E14 Agenda de entrevistas | Parcial | **Parcial** (sem filtros por entrevistador/vaga nem criação pela agenda) |
| E15 Entrevista e scorecard | Conforme | **Conforme** |
| E16 Propostas | Parcial | **Conforme** (nova proposta funcional, filtros) |
| E17 Proposta envio/detalhe | Detalhe placeholder | **Conforme** |
| E18 Landing overview | Ausente | **Conforme** |
| E19 Editor da landing | Conforme | **Conforme** (blocos persistidos na API) |
| E20 Domínio próprio | Placeholder | **Conforme** (API de domínio) |
| E21 Perfil da empresa | Placeholder | **Conforme** |
| E22 Locais | Placeholder | **Conforme** (listar/criar/remover endereços + CEP) |
| E23 Equipe e papéis | Parcial | **Conforme** |
| E23B Papéis e permissões | Parcial | **Conforme** (matriz ilustrativa; papéis fixos) |
| E24 Convites | Conforme | **Conforme** |
| E25/E26/E27 Analytics | Parcial | **Conforme** (visão geral/funil + exportar) |
| E28 Configurações gerais | Parcial | **Conforme** (LGPD e notificações persistidas na API) |
| E28B Relatórios | Parcial (localStorage) | **Conforme** (histórico na API) |
| E29 IA | Ausente | **Conforme** |
| E30 Integrações | Mock | **Conforme** (API real) |
| E31 API keys e webhooks | "Conforme" visual (backend inexistente) | **Conforme** (CRUD real, entregas, test/replay) |
| E32 Plano | Parcial | **Conforme** (CNPJ real, cancelar/reativar, uso real) |
| E32B Troca de planos | Parcial | **Parcial** (sem simulação de pro-rata; checkout real dependente de Asaas) |
| E32C Faturamento/NF-e | Parcial (localStorage) | **Conforme** (dados fiscais na API) |
| E33 Configurações (preferências) | Coberto por E28 | **Conforme** |
| E34 Ajuda | Divergente | **Conforme** (FAQ contextual) |

### 3.5 SuperAdmin (D01–D20) — `/admin/...`

Todas as telas eram **ausentes**. Foram implementadas: D01 cockpit, D02 empresas, D03 empresa detalhe, D04 usuários, D05 usuário detalhe, D06 vagas globais, D07 vaga/moderação, D08 candidatos globais, D09 candidaturas globais, D10 planos (CRUD), D11 assinaturas, D12 financeiro, D13 IA/custos, D14 moderação, D15 LGPD, D16 auditoria, D17 integrações/webhooks globais (persistido em `admin.settings`), D17b configurações da plataforma, D18 feature flags, D19 saúde técnica, D20 suporte. Layout escuro responsivo com `RouteGuard requireSuperAdmin`.

### 3.6 Extras de frontend (não previstos no catálogo)

- `/design-system` (showcase de componentes).
- Subabas: `/equipe/permissoes` (E23B), `/plano/trocar` (E32B), `/plano/faturamento` (E32C), `/configuracoes/integracoes` (E30), `/configuracoes/api-webhooks` (E31), `/analytics/relatorios` (E28B), `/propostas/nova`, `/admin/integracoes`, `/admin/configuracoes`.
- `/app/matches` e `/app/alertas` existem nos protótipos (c18/c19) e no catálogo.

---

## 4. O que foi feito nesta rodada

### 4.1 Backend (novos arquivos e alterações)

**Novos arquivos**
- `src/HireBridge.Domain/Integrations/IntegrationConnection.cs`
- `src/HireBridge.Domain/Integrations/CompanyApiKey.cs`
- `src/HireBridge.Domain/Integrations/Webhook.cs`
- `src/HireBridge.Domain/Integrations/WebhookDelivery.cs`
- `src/HireBridge.Domain/Analytics/AnalyticsExport.cs`
- `src/HireBridge.Domain/Billing/CompanyFiscalData.cs`
- `src/HireBridge.Infrastructure/Persistence/Configurations/Integrations/IntegrationConfigurations.cs`
- `src/HireBridge.Infrastructure/Persistence/Configurations/Analytics/AnalyticsExportConfiguration.cs`
- `src/HireBridge.Infrastructure/Persistence/Configurations/Billing/CompanyFiscalDataConfiguration.cs`
- `src/HireBridge.Infrastructure/Persistence/Migrations/20261229140556_AddIntegrationsAndExtras.cs` (+ Designer e snapshot)
- `src/HireBridge.Api/Endpoints/MeEndpoints.cs`
- `src/HireBridge.Api/Endpoints/CandidateExtrasEndpoints.cs`
- `src/HireBridge.Api/Endpoints/CompanyExtrasEndpoints.cs`
- `src/HireBridge.Api/Endpoints/BillingExtrasEndpoints.cs`
- `src/HireBridge.Api/Endpoints/ResumeExtrasEndpoints.cs`
- `src/HireBridge.Api/Endpoints/AdminExtrasEndpoints.cs`

**Arquivos alterados**
- `src/HireBridge.Api/Program.cs` — registro de `MapMeEndpoints`, `MapCandidateExtrasEndpoints`, `MapCompanyExtrasEndpoints`, `MapBillingExtrasEndpoints`, `MapResumeExtrasEndpoints`, `MapAdminExtrasEndpoints`.
- `src/HireBridge.Api/Endpoints/AuthEndpoints.cs` — `mfa/setup` deriva usuário do token.
- `src/HireBridge.Api/Endpoints/NotificationEndpoints.cs` — `GET /notifications/preferences` real.
- `src/HireBridge.Api/Endpoints/CompanyEndpoints.cs` — convite retorna DTO completo.
- `src/HireBridge.Api/Endpoints/CompanyPageEndpoints.cs` — domínio próprio (`POST/DELETE /page/domain`).
- `src/HireBridge.Api/Endpoints/PublicEndpoints.cs` — vagas por slug da empresa, autocomplete real, talent pool público.
- `src/HireBridge.Api/Endpoints/AnalyticsEndpoints.cs` — cockpit exige `SuperAdmin`.
- `src/HireBridge.Api/Endpoints/MatchingEndpoints.cs` — removida rota duplicada `/search/jobs`.
- `src/HireBridge.Api/Endpoints/JobEndpoints.cs` — removida rota duplicada `/jobs/{id}/stats`.
- `src/HireBridge.Application/Identity/Commands/Login/LoginCommand.cs` e `VerifyMfa/VerifyMfaCommand.cs` — refresh token retornado.
- `src/HireBridge.Application/Candidates/Queries/GetCandidateDashboardQuery.cs` — views e recomendações reais.
- `src/HireBridge.Application/Companies/Queries/GetCompanyDashboardQuery.cs` — dashboard real (formato aninhado).
- `src/HireBridge.Application/Jobs/Queries/GetJobQuery.cs` — inclui etapas e perguntas de triagem.
- `src/HireBridge.Application/Ats/Queries/GetApplicationQuery.cs` — inclui dados do candidato, vaga e currículo.
- `src/HireBridge.Application/Billing/Abstractions/IPaymentGateway.cs`, `Commands/CreateCheckout/CreateCheckoutCommand.cs`, `src/HireBridge.Infrastructure/Billing/AsaasPaymentGateway.cs` — valor real do plano.
- `src/HireBridge.Domain/Jobs/JobFollows.cs` — métodos de atualização de `JobAlert`.
- `src/HireBridge.Domain/Content/CandidatePage.cs` — `ChangeSlug`, `IncrementViews`.
- `src/HireBridge.Domain/Companies/CompanyInvitation.cs` — `Renew`.
- `src/HireBridge.Infrastructure/Persistence/HireBridgeDbContext.cs` e `Repositories/JobRepository.cs` (includes de detalhes da vaga).

### 4.2 Frontend (novos arquivos e alterações)

**Autenticação / infraestrutura**
- `web/src/lib/api.ts` — token em memória via `setApiToken/getApiToken`, `Authorization` automático, retry único de 401 via refresh BFF.
- `web/src/components/providers/auth-provider.tsx`, `web/src/lib/auth-types.ts` — refresh token no payload de sessão e registro do token.
- `web/src/app/api/auth/session/route.ts`, `refresh/route.ts`, `logout/route.ts` — BFF com cookies httpOnly `hb_at`, `hb_rt`, `hb_user`; refresh real na API e logout revogando sessão.

**SuperAdmin (novo)**
- `web/src/lib/admin-api.ts`
- `web/src/components/layout/admin-layout.tsx` (reescrito)
- `web/src/components/admin/admin-ui.tsx`, `revenue-chart.tsx`, `hooks.ts`
- `web/src/app/admin/layout.tsx`, `page.tsx`
- `web/src/app/admin/cockpit/page.tsx`, `empresas/page.tsx`, `empresas/[id]/page.tsx`, `usuarios/page.tsx`, `usuarios/[id]/page.tsx`, `vagas/page.tsx`, `vagas/[id]/page.tsx`, `candidatos/page.tsx`, `candidaturas/page.tsx`, `planos/page.tsx`, `assinaturas/page.tsx`, `financeiro/page.tsx`, `ia/page.tsx`, `moderacao/page.tsx`, `lgpd/page.tsx`, `auditoria/page.tsx`, `integracoes/page.tsx`, `configuracoes/page.tsx`, `configuracoes/webhooks/page.tsx`, `feature-flags/page.tsx`, `saude/page.tsx`, `suporte/page.tsx`

**Público**
- `web/src/app/not-found.tsx`
- `web/src/app/(public)/planos/page.tsx`, `planos-client.tsx`
- `web/src/app/(public)/legal/privacidade/page.tsx`, `legal/termos/page.tsx`
- `web/src/app/(public)/ajuda/page.tsx`, `ajuda-client.tsx`
- `web/src/app/(public)/contato/page.tsx`, `contato-client.tsx`
- `web/src/app/(public)/p/[slug]/page.tsx`, `copy-link-button.tsx`, `error.tsx`
- `web/src/app/(public)/vagas/vagas-client.tsx`, `share-button.tsx`
- `web/src/app/(public)/vagas/[slug]/encerrada/page.tsx`
- Removido `web/src/app/page.tsx` (duplicava `/`)
- Editados: `web/src/lib/public-api.ts`, `web/src/components/layout/public-layout.tsx`, `web/src/app/(public)/vagas/page.tsx`, `web/src/app/(public)/vagas/[slug]/page.tsx`, `web/src/app/(public)/empresas/[slug]/page.tsx`

**Auth**
- `web/src/app/(auth)/verificar-email/page.tsx` (reenvio real + e-mail via query)
- `web/src/app/(auth)/2fa/page.tsx` (contador TOTP real)
- `web/src/app/(auth)/cadastro/candidato/page.tsx`, `cadastro/empresa/page.tsx`, `convite/[token]/page.tsx`, `selecionar-empresa/page.tsx` (redirects corretos)

**Empresa**
- Novos: `web/src/app/(company)/empresa/[companyId]/landing/page.tsx`, `vagas/[jobId]/editar/page.tsx`, `ia/page.tsx`
- Editados: `web/src/lib/company-api.ts` (mocks removidos, novos endpoints, `downloadApplicationResume`, `updateJob`, `listJobApplications`, `listAddresses`, etc.), `company-layout.tsx`, `company-sidebar.tsx`, `company-topbar.tsx`, `candidaturas/[applicationId]/page.tsx`, `vagas/[jobId]/candidatos/page.tsx`, `dominio/page.tsx`, `perfil/page.tsx`, `locais/page.tsx`, `ajuda/page.tsx`, `vagas/[jobId]/configuracoes/page.tsx`, `analytics/page.tsx`, `analytics/relatorios/page.tsx`, `configuracoes/page.tsx`, `configuracoes/integracoes/page.tsx`, componentes `settings/*`, `landing/*`, `billing/*`, `propostas/[proposalId]/page.tsx`, `propostas/nova/page.tsx`, `vagas/nova/page.tsx`, `vagas/page.tsx`, `inicio/page.tsx`, `vagas/[jobId]/pipeline/page.tsx`, `vagas/[jobId]/metricas/page.tsx`, `candidatos/page.tsx`.

**Candidato**
- Novos: `web/src/app/(candidate)/app/page.tsx` (redirect), `perfil/privacidade/page.tsx`
- Editados: `web/src/lib/candidate-api.ts`, `components/candidate/profile-header.tsx`, `app/inicio/page.tsx`, `app/vagas-salvas/page.tsx`, `app/recomendadas/page.tsx`, `app/matches/page.tsx`, `app/candidaturas/page.tsx`, `app/candidaturas/[id]/page.tsx`, `app/perfil/page.tsx`, `app/perfil/experiencias/page.tsx`, `app/perfil/formacao/page.tsx`, `app/perfil/preferencias/page.tsx`, `app/curriculos/page.tsx`, `app/curriculos/novo/page.tsx`, `app/curriculos/importar/page.tsx`, `app/curriculos/[id]/editor/page.tsx`, `app/curriculos/[id]/ats/page.tsx`, `app/curriculos/[id]/preview/page.tsx`, `app/configuracoes/page.tsx`, `app/alertas/page.tsx`, `app/entrevistas/page.tsx`, `app/propostas/page.tsx`, `app/perfil-publico/page.tsx`, `app/ajuda/page.tsx`.

### 4.3 Documentação

- Copiados para `docs/` os arquivos que só existiam em `C:\Projetos\Documentos\HireBridge\Documentação`: `README.md`, `Proposta_Tela_HireBridge.md`, `GUIA_USO_HIREBRIDGE.md`, `MARCA_E_IDENTIDADE.md`, `openapi.yaml`.
- Criado `docs/CONFORMIDADE_HIREBRIDGE.md` (este documento).
- `docs/API_REFERENCE.md` — nova seção 27 com todos os endpoints adicionais.
- `docs/MASTER_SPECIFICATION_HireBridge.md` — adendo de implementação (seção final).
- `docs/Proposta_Tela_HireBridge.md` — catálogo complementado com rotas extras e telas implementadas.
- `docs/README.md` — índice atualizado com o relatório de conformidade.
- Cópias espelhadas em `C:\Projetos\Documentos\HireBridge\Documentação\`.

---

## 5. Pendências remanescentes (priorizadas)

**P1 — Conformidade funcional**
1. Importação automática de currículo PDF/DOCX (backend + frontend C13) e storage de arquivos/upload de logo/avatar.
2. Entrega HTTP real de webhooks + outbox + dispatcher; autenticação de API key nas rotas públicas.
3. Editor de currículo completo (editar todas as seções, reordenar, adicionar seção) — C10.
4. Cadastro de empresa em 4 etapas (segmento, porte, CEP, plano, primeira vaga) — A03; preview de convite (A07); `trustBrowser` no MFA (A09).
5. Simulação real de pro-rata na troca de planos (E32B) e fluxo de pagamento/NF-e (Asaas).
6. Agenda de entrevistas com criação/filtros por entrevistador e vaga (E14); filtros/convite a vaga no banco de talentos (E11).

**P2 — Backend/qualidade**
7. `POST /ai/career-chat`, `POST /ai/resume-tailor`, artefatos/feedback de IA; compra de créditos; assinatura Pro do candidato; dunning; validação de assinatura do webhook Asaas.
8. Worker: `RecalculateMatches` efetivo, digest de alertas/notificações, expiração de vagas, sitemap, limpeza de idempotência.
9. Envelope padrão com `requestId/traceId`, `X-Request-Id`, `Idempotency-Key`, rate limiting.
10. Ampliar testes: integração de API/IDOR, contrato dos novos endpoints, E2E dos fluxos críticos; testes de componentes para as novas páginas admin/públicas.

**P3 — Produto (fora do MVP)**
11. Impersonation read-only, Hiring Manager/custom roles, comunicações admin, relatórios em XLSX/PDF reais, diversidade/benchmark de analytics.
