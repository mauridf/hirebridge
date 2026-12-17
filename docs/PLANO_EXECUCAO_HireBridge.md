# Plano de Execução — HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Objetivo:** transformar a documentação em software, em etapas pequenas, testáveis e reversíveis.

---

## 1. Como usar

- Cada etapa tem **objetivo**, **tarefas**, **critério de aceite** e **commits sugeridos**.
- Uma etapa só começa quando a anterior está em staging.
- Cada etapa termina com demo, testes verdes e documentação atualizada.
- Commits seguem Conventional Commits: `feat(scope): ...`, `fix(scope): ...`, `test(scope): ...`, `docs(scope): ...`.
- Feature flags para tudo que ainda não está pronto para o usuário final.

---

## 2. Cronograma

| Etapa | Semana | Foco |
|---|---|---|
| E01–E04 | 1–2 | Fundação |
| E05–E07 | 3–4 | Identidade e tenancy |
| E08–E10 | 5–6 | Empresa, vagas e landing |
| E11–E13 | 7–8 | Candidato, currículo e candidatura |
| E14–E15 | 9–10 | ATS, entrevistas e propostas |
| E16–E17 | 11–12 | Busca, matching e IA |
| E18–E19 | 13–14 | Analytics e billing |
| E20–E21 | 15–16 | SuperAdmin e notificações |
| E22–E24 | 17–22 | LGPD, QA, performance e lançamento |

---

## 3. Etapas detalhadas

### E01 — Monorepo e padrões

**Objetivo:** criar a base do código.

**Tarefas:**

- [ ] Criar monorepo (`src/`, `web/`, `tests/`, `docs/`, `infra/`).
- [ ] Solution .NET com Domain, Application, Infrastructure, Api, Worker.
- [ ] Next.js 16 com App Router, TypeScript strict, Tailwind 4, shadcn/ui.
- [ ] EditorConfig, Prettier, ESLint, Roslyn analyzers.
- [ ] `Directory.Build.props` e `global.json`.
- [ ] README de desenvolvimento.

**Aceite:** `dotnet build` e `pnpm build` verdes; lint sem erro.

**Commits:** `chore(repo): bootstrap monorepo`, `chore(api): add solution skeleton`.

**Estimativa:** 2 dias.

---

### E02 — Infra local

**Objetivo:** ambiente reproduzível em uma máquina.

**Tarefas:**

- [ ] `docker-compose.yml` com PostgreSQL 17, MinIO, Mailpit.
- [ ] Extensões: pgcrypto, citext, vector, pg_trgm, unaccent.
- [ ] Script de criação de schemas.
- [ ] `.env.example` completo.
- [ ] Makefile/ps1 com `up`, `down`, `reset`, `migrate`, `seed`.
- [ ] Documentar no [DEPLOY.md](DEPLOY.md).

**Aceite:** `docker compose up` sobe tudo; API conecta; health check verde.

**Commits:** `chore(infra): add local docker compose`, `chore(db): add extensions and schemas`.

**Estimativa:** 1 dia.

---

### E03 — CI/CD

**Objetivo:** todo push validado e deploy automático em staging.

**Tarefas:**

- [ ] GitHub Actions: build, lint, test, coverage.
- [ ] Cache de dependências.
- [ ] Build de imagens Docker.
- [ ] Deploy Render (API, web, worker) via hook.
- [ ] Migrations no deploy.
- [ ] Smoke test pós-deploy.
- [ ] Branch protection.

**Aceite:** PR bloqueia se teste falhar; staging atualiza em < 10 min.

**Commits:** `ci: add build and test workflow`, `ci: add staging deploy`.

**Estimativa:** 2 dias.

---

### E04 — Design system

**Objetivo:** UI consistente e acessível.

**Tarefas:**

- [ ] Tokens (cores, tipografia, espaçamento, sombra).
- [ ] Componentes: Button, Input, Select, Combobox, Dialog, Drawer, Table, Tabs, Badge, Toast, Card, EmptyState, Stepper, Timeline, Kanban.
- [ ] Layouts: público, auth, candidato, empresa, admin.
- [ ] Tema e dark mode do candidato (fase 2).
- [ ] Página de exemplo.
- [ ] Testes de acessibilidade básicos.

**Aceite:** componentes usados nas telas de auth; axe sem crítico.

**Commits:** `feat(ui): add design tokens`, `feat(ui): add base components`.

**Estimativa:** 3 dias.

---

### E05 — Auth backend

**Objetivo:** identidade segura.

**Tarefas:**

- [ ] Entidades User, Session, EmailToken, Consent.
- [ ] Argon2id, JWT RS256, refresh rotativo.
- [ ] Endpoints de cadastro, login, refresh, logout, reset, verificação.
- [ ] MFA TOTP.
- [ ] Rate limit e bloqueio.
- [ ] E-mails transacionais.
- [ ] Testes unitários e de integração.

**Aceite:** fluxo completo de cadastro/login/verificação/reset; testes verdes; sem PII em log.

**Commits:** `feat(iam): add user and session`, `feat(iam): add auth endpoints`, `test(iam): cover auth flows`.

**Estimativa:** 4 dias.

---

### E06 — Auth frontend

**Objetivo:** telas de entrada integradas.

**Tarefas:**

- [ ] `/entrar`, `/cadastro`, `/recuperar-senha`, `/redefinir-senha`, `/verificar-email`.
- [ ] `/cadastro/candidato` e `/cadastro/empresa`.
- [ ] BFF com cookies httpOnly.
- [ ] Guards de rota por persona.
- [ ] Redirect pós-login (incluindo `next`/intent).
- [ ] Estados de erro e loading.

**Aceite:** candidato e empresa entram e são redirecionados corretamente; sessão persiste; logout limpa.

**Commits:** `feat(web): add auth pages`, `feat(web): add route guards`.

**Estimativa:** 3 dias.

---

### E07 — Multi-tenancy e RLS

**Objetivo:** isolamento inviolável.

**Tarefas:**

- [ ] `TenantContext` e middleware.
- [ ] `switch-context`.
- [ ] EF Core query filters.
- [ ] RLS em todas as tabelas operacionais.
- [ ] Role de aplicação e role pública.
- [ ] Testes de IDOR.
- [ ] Auditoria de acesso cross-tenant.

**Aceite:** empresa A não acessa B em nenhum endpoint; testes no CI; SuperAdmin auditado.

**Commits:** `feat(tenancy): add tenant context`, `feat(db): enable rls`, `test(security): add idor suite`.

**Estimativa:** 3 dias.

---

### E08 — Empresas e equipe

**Objetivo:** cadastro e gestão de empresas.

**Tarefas:**

- [ ] CRUD de empresa, endereço, contato.
- [ ] CEP (ViaCEP) e geocoding (Nominatim) com cache.
- [ ] Logo/capa com upload.
- [ ] Membership e convites.
- [ ] Seletor de empresa.
- [ ] Perfil da empresa no app.
- [ ] Testes.

**Aceite:** criar empresa com CEP autocompletado e mapa; convidar e aceitar; trocar contexto.

**Commits:** `feat(companies): add company crud`, `feat(companies): add invitations`.

**Estimativa:** 5 dias.

---

### E09 — Vagas

**Objetivo:** criar e publicar vagas completas.

**Tarefas:**

- [ ] CRUD de vaga.
- [ ] Skills, benefícios, etapas, perguntas.
- [ ] Localização e geocoding.
- [ ] Estados e transições.
- [ ] Validação de publicação.
- [ ] Duplicação.
- [ ] Preview.
- [ ] Testes.

**Aceite:** publicar vaga completa; bloquear incompleta; pausar/retomar/encerrar.

**Commits:** `feat(jobs): add job crud`, `feat(jobs): add publish workflow`.

**Estimativa:** 5 dias.

---

### E10 — Landing pages

**Objetivo:** página pública por empresa.

**Tarefas:**

- [ ] Modelo de página e editor de blocos.
- [ ] Render SSR com dados da empresa e vagas.
- [ ] SEO, OG, JSON-LD, sitemap.
- [ ] Mapa.
- [ ] Analytics de visita/clique.
- [ ] Publicar/despublicar.
- [ ] Domínio próprio (flag).
- [ ] Lighthouse ≥ 90.

**Aceite:** landing no ar em < 5 min após publicar vaga; indexável; mobile perfeito.

**Commits:** `feat(pages): add company landing`, `feat(seo): add metadata and json-ld`.

**Estimativa:** 5 dias.

---

### E11 — Perfil do candidato

**Objetivo:** perfil completo e reutilizável.

**Tarefas:**

- [ ] Dados pessoais, headline, resumo, links.
- [ ] Experiências, formação, skills, idiomas, certificações, projetos.
- [ ] Preferências.
- [ ] Completude.
- [ ] Visibilidade.
- [ ] Upload/importação de currículo.
- [ ] Dashboard.

**Aceite:** perfil completo com salvamento automático; completude correta; candidatura permitida com 40%.

**Commits:** `feat(candidates): add profile`, `feat(candidates): add resume import`.

**Estimativa:** 5 dias.

---

### E12 — Currículo ATS

**Objetivo:** gerar currículo que passa em ATS.

**Tarefas:**

- [ ] Builder a partir do perfil.
- [ ] Templates (5).
- [ ] Preview HTML.
- [ ] PDF (QuestPDF) e DOCX (OpenXML).
- [ ] Score ATS e relatório.
- [ ] Análise por vaga.
- [ ] Tailoring ético.
- [ ] Testes de parsing.

**Aceite:** PDF com texto extraível; score coerente; nenhuma invenção; exportação < 3s.

**Commits:** `feat(resumes): add builder`, `feat(resumes): add ats score`, `feat(resumes): add pdf export`.

**Estimativa:** 6 dias.

---

### E13 — Candidaturas

**Objetivo:** candidatura ponta a ponta.

**Tarefas:**

- [ ] Endpoint idempotente.
- [ ] Validação de vaga/perfil/duplicidade.
- [ ] Respostas de triagem.
- [ ] Snapshot de match.
- [ ] Timeline.
- [ ] Minhas candidaturas.
- [ ] Notificações.
- [ ] Testes.

**Aceite:** candidato vindo da landing se cadastra, volta à vaga e se candidata sem perder contexto.

**Commits:** `feat(ats): add application`, `feat(ats): add timeline`.

**Estimativa:** 4 dias.

---

### E14 — Pipeline ATS

**Objetivo:** gestão visual das candidaturas.

**Tarefas:**

- [ ] Lista e kanban.
- [ ] Movimento de etapa.
- [ ] Reprovação com motivo.
- [ ] Notas internas.
- [ ] Filtros e ordenação.
- [ ] SLA.
- [ ] Exportação CSV.
- [ ] Talent pool.

**Aceite:** mover candidato gera evento, notificação e recálculo de SLA; notas invisíveis ao candidato.

**Commits:** `feat(ats): add pipeline`, `feat(ats): add talent pool`.

**Estimativa:** 5 dias.

---

### E15 — Entrevistas e propostas

**Objetivo:** fechar o ciclo até a contratação.

**Tarefas:**

- [ ] Agendamento e cancelamento.
- [ ] Convites e `.ics`.
- [ ] Scorecard.
- [ ] Proposta e aceite.
- [ ] Expiração.
- [ ] Contratação.
- [ ] Testes.

**Aceite:** entrevista agenda e notifica; proposta aceita move para contratado e fecha vaga.

**Commits:** `feat(interviews): add scheduling`, `feat(offers): add offer flow`.

**Estimativa:** 5 dias.

---

### E16 — Busca e matching

**Objetivo:** encontrar e ranquear.

**Tarefas:**

- [ ] `search_vector` e índices.
- [ ] Busca pública com filtros.
- [ ] Busca de talentos.
- [ ] Embeddings e busca híbrida.
- [ ] Algoritmo de matching e breakdown.
- [ ] Recalculo assíncrono.
- [ ] Testes de score.

**Aceite:** busca p95 < 400 ms; match explica cada dimensão; atributos protegidos excluídos.

**Commits:** `feat(search): add job search`, `feat(matching): add score engine`.

**Estimativa:** 6 dias.

---

### E17 — IA

**Objetivo:** assistente útil e seguro.

**Tarefas:**

- [ ] Gateway de provedores.
- [ ] Quotas e créditos.
- [ ] Descrição, perguntas, ATS, resumo, match explanation.
- [ ] Cache e fallback.
- [ ] Moderação e PII.
- [ ] UI de rascunho e revisão.
- [ ] Métricas de uso.

**Aceite:** gerar descrição e perguntas; falha não consome crédito; fallback funciona.

**Commits:** `feat(ai): add provider gateway`, `feat(ai): add job assistant`.

**Estimativa:** 6 dias.

---

### E18 — Analytics

**Objetivo:** dashboards úteis.

**Tarefas:**

- [ ] Eventos e agregações.
- [ ] Dashboard da empresa.
- [ ] Dashboard do candidato.
- [ ] Funil, fontes, SLA, time-to-hire.
- [ ] Exportação.
- [ ] Cache.

**Aceite:** dashboard carrega < 800 ms; números batem com eventos; exportação funciona.

**Commits:** `feat(analytics): add metrics pipeline`, `feat(analytics): add dashboards`.

**Estimativa:** 5 dias.

---

### E19 — Billing

**Objetivo:** cobrar e limitar.

**Tarefas:**

- [ ] Planos e limites.
- [ ] Assinatura e trial.
- [ ] Checkout Asaas.
- [ ] Webhooks idempotentes.
- [ ] Faturas.
- [ ] Créditos.
- [ ] Dunning básico.
- [ ] UI de plano.

**Aceite:** assinar, pagar (sandbox), liberar limites; webhook duplicado não duplica cobrança.

**Commits:** `feat(billing): add plans and subscription`, `feat(billing): add asaas webhook`.

**Estimativa:** 6 dias.

---

### E20 — SuperAdmin

**Objetivo:** controlar o negócio.

**Tarefas:**

- [ ] Cockpit.
- [ ] Empresas, usuários, vagas.
- [ ] Moderação.
- [ ] Uso de IA.
- [ ] Auditoria.
- [ ] Feature flags.
- [ ] Impersonation read-only.
- [ ] LGPD.

**Aceite:** cockpit com MRR e uso; moderar vaga; toda ação auditada.

**Commits:** `feat(admin): add cockpit`, `feat(admin): add moderation`.

**Estimativa:** 5 dias.

---

### E21 — Notificações

**Objetivo:** manter todos informados.

**Tarefas:**

- [ ] In-app e contador.
- [ ] E-mail transacional.
- [ ] Preferências.
- [ ] Digest.
- [ ] Templates.
- [ ] Retry.

**Aceite:** eventos críticos notificam; preferências respeitadas; sem duplicidade.

**Commits:** `feat(notify): add notifications`, `feat(notify): add preferences`.

**Estimativa:** 3 dias.

---

### E22 — LGPD e segurança

**Objetivo:** conformidade e confiança.

**Tarefas:**

- [ ] Exportação e exclusão.
- [ ] Retenção automática.
- [ ] Auditoria imutável.
- [ ] RIPD.
- [ ] Pentest.
- [ ] Correções.
- [ ] Política de privacidade e termos.
- [ ] DPO e canal.

**Aceite:** exportação em 15 dias; exclusão anonimiza; pentest sem crítico.

**Commits:** `feat(lgpd): add export and delete`, `fix(security): address pentest findings`.

**Estimativa:** 5 dias (+ pentest).

---

### E23 — QA e performance

**Objetivo:** qualidade de lançamento.

**Tarefas:**

- [ ] 10 E2E verdes.
- [ ] k6 nos endpoints quentes.
- [ ] Acessibilidade.
- [ ] Testes de contrato.
- [ ] Cobertura.
- [ ] Correções.

**Aceite:** metas de performance; axe sem crítico; cobertura ≥ 75%.

**Commits:** `test(e2e): add critical flows`, `perf(api): optimize hot queries`.

**Estimativa:** 4 dias.

---

### E24 — Lançamento

**Objetivo:** ir ao ar com segurança.

**Tarefas:**

- [ ] Domínio, TLS, e-mail (SPF/DKIM/DMARC).
- [ ] Monitoramento e alertas.
- [ ] Backup e restore testados.
- [ ] Runbook.
- [ ] Onboarding e ajuda.
- [ ] Plano de comunicação.
- [ ] Go-live checklist.

**Aceite:** produção estável por 7 dias; suporte pronto; rollback testado.

**Commits:** `chore(release): prepare v1.0.0`, `docs(ops): add runbook`.

**Estimativa:** 3 dias.

---

## 4. Checklist diário

- [ ] Pull da main e branch nova.
- [ ] Testes locais verdes.
- [ ] Commits pequenos e descritivos.
- [ ] PR com descrição e screenshots.
- [ ] Revisão de segurança (tenant, PII, authz).
- [ ] Atualizar documentação se mudou contrato.
- [ ] Verificar staging após merge.
- [ ] Registrar bloqueios no daily.

---

## 5. Definição de concluído da fase

Uma fase termina quando:

- [ ] Todas as histórias P0 estão em produção/staging.
- [ ] Testes verdes e cobertura na meta.
- [ ] Nenhum bug crítico aberto.
- [ ] Performance dentro da meta.
- [ ] Documentação atualizada.
- [ ] Demo aprovada.
- [ ] Go/No-Go registrado.

---

## 6. Comandos úteis

```bash
# Infra
docker compose up -d
docker compose down
./scripts/reset-db.ps1

# API
dotnet run --project src/HireBridge.Api
dotnet test
dotnet ef migrations add <Name> -p src/HireBridge.Infrastructure -s src/HireBridge.Api
dotnet ef database update -p src/HireBridge.Infrastructure -s src/HireBridge.Api

# Web
pnpm install
pnpm dev
pnpm lint
pnpm test
pnpm build

# E2E
pnpm playwright test
pnpm playwright test --ui

# Performance
k6 run performance/search.js
```

---

## 7. Documentos relacionados

- [BACKLOG.md](BACKLOG.md)
- [ROADMAP.md](ROADMAP.md)
- [TEST_PLAN.md](TEST_PLAN.md)
- [DEPLOY.md](DEPLOY.md)
- [ARQUITETURA_HireBridge.md](ARQUITETURA_HireBridge.md)
