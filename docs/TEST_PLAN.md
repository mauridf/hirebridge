# Plano de Testes — HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Público:** engenharia, QA e product.

---

## 1. Objetivo

Definir a estratégia de testes do HireBridge: níveis, cobertura, casos críticos, automação, performance, segurança, acessibilidade, dados e CI/CD.

---

## 2. Pirâmide

```text
            ┌──────────────┐
            │  E2E (10%)   │  Playwright
            ├──────────────┤
            │ Integração   │  API + PostgreSQL (Testcontainers)
            │   (30%)      │
            ├──────────────┤
            │ Unitários    │  Domínio, serviços, validators
            │   (60%)      │
            └──────────────┘
```

| Nível | Ferramenta | Escopo | Meta |
|---|---|---|---|
| Unitário | xUnit + FluentAssertions | Domínio, regras, cálculos | 80% no domínio |
| Integração | xUnit + Testcontainers + Respawn | API + banco + RLS | 70% dos endpoints |
| Contrato | Schemathesis/OpenAPI | Contratos | 100% dos endpoints |
| E2E | Playwright | Fluxos críticos | 10 fluxos |
| Performance | k6 | Endpoints quentes | 5 cenários |
| Segurança | OWASP ZAP + testes próprios | IDOR, authz, upload | Contínuo |
| Acessibilidade | axe-core + manual | Telas críticas | WCAG 2.2 AA |

---

## 3. Cobertura mínima

| Área | Meta |
|---|---|
| Domínio (regras) | 90% |
| Application (handlers) | 80% |
| API (endpoints) | 70% |
| Global | 75% |
| Fluxos E2E críticos | 100% |

Cobertura é meio, não fim. Regras de negócio e isolamento têm prioridade.

---

## 4. Estrutura de testes

```text
tests/
├── HireBridge.UnitTests/
│   ├── Domain/
│   │   ├── Jobs/
│   │   ├── Applications/
│   │   ├── Candidates/
│   │   ├── Resumes/
│   │   └── Billing/
│   ├── Application/
│   └── Matching/
├── HireBridge.IntegrationTests/
│   ├── Api/
│   ├── Persistence/
│   ├── Security/
│   └── Fixtures/
├── HireBridge.ContractTests/
├── e2e/
│   ├── auth.spec.ts
│   ├── company.spec.ts
│   ├── candidate.spec.ts
│   ├── ats.spec.ts
│   ├── resume.spec.ts
│   ├── billing.spec.ts
│   ├── admin.spec.ts
│   └── lgpd.spec.ts
└── performance/
    ├── search.js
    ├── applications.js
    └── dashboard.js
```

### 4.1 Convenções

- Nome: `Metodo_Estado_ResultadoEsperado`.
- Um assert principal por teste.
- Sem dependência de ordem.
- Dados isolados por teste.
- Tempo máximo de 5s por teste unitário.

---

## 5. Casos unitários críticos

### 5.1 Identidade — `UT-IAM`

| ID | Caso |
|---|---|
| UT-IAM-001 | Senha válida gera hash Argon2id verificável |
| UT-IAM-002 | Senha < 10 caracteres é rejeitada |
| UT-IAM-003 | Senha comum é rejeitada |
| UT-IAM-004 | Token de reset expirado é inválido |
| UT-IAM-005 | Refresh token usado duas vezes revoga a família |
| UT-IAM-006 | 5 falhas bloqueiam login progressivamente |
| UT-IAM-007 | MFA inválido não autentica |
| UT-IAM-008 | Recovery code é de uso único |
| UT-IAM-009 | Consentimento registra versão e data |
| UT-IAM-010 | Troca de contexto exige membership ativo |

### 5.2 Empresas — `UT-COM`

| ID | Caso |
|---|---|
| UT-COM-001 | Slug duplicado é rejeitado |
| UT-COM-002 | CNPJ inválido é rejeitado |
| UT-COM-003 | Empresa suspensa não publica |
| UT-COM-004 | Remoção de membro revoga acesso |
| UT-COM-005 | Convite expirado não pode ser aceito |
| UT-COM-006 | Owner não pode ser removido sem transferência |
| UT-COM-007 | Endereço geocodificado persiste lat/lng |
| UT-COM-008 | Empresa soft-deleted despublica vagas |

### 5.3 Vagas — `UT-JOB`

| ID | Caso |
|---|---|
| UT-JOB-001 | Vaga incompleta não publica |
| UT-JOB-002 | `salaryMin > salaryMax` é rejeitado |
| UT-JOB-003 | Transições inválidas são bloqueadas |
| UT-JOB-004 | Vaga remota sem endereço é válida com região |
| UT-JOB-005 | Pipeline exige ordem única |
| UT-JOB-006 | Duplicar vaga não copia candidaturas |
| UT-JOB-007 | Encerrar vaga preserva candidaturas |
| UT-JOB-008 | Vaga pausada não aceita candidatura |
| UT-JOB-009 | Slug é único por empresa |
| UT-JOB-010 | Vaga de outra empresa não é acessível |

### 5.4 Candidaturas — `UT-ATS`

| ID | Caso |
|---|---|
| UT-ATS-001 | Candidatura duplicada é rejeitada |
| UT-ATS-002 | Candidatura em vaga fechada é rejeitada |
| UT-ATS-003 | Perfil mínimo incompleto retorna campos faltantes |
| UT-ATS-004 | Transição `received → hired` direta é inválida |
| UT-ATS-005 | Reprovação exige motivo |
| UT-ATS-006 | Candidato pode desistir |
| UT-ATS-007 | Empresa não pode desistir |
| UT-ATS-008 | Contratado encerra processo |
| UT-ATS-009 | Talent pool exige consentimento |
| UT-ATS-010 | Timeline registra toda transição |
| UT-ATS-011 | Nota interna não é exposta ao candidato |
| UT-ATS-012 | SLA é recalculado na mudança |

### 5.5 Currículos — `UT-RSM`

| ID | Caso |
|---|---|
| UT-RSM-001 | Score ATS soma 100 |
| UT-RSM-002 | Currículo com tabela perde parseabilidade |
| UT-RSM-003 | Falta de contato reduz completude |
| UT-RSM-004 | Keywords obrigatórias pesam 3x |
| UT-RSM-005 | Tailoring não cria experiência |
| UT-RSM-006 | PDF tem texto extraível |
| UT-RSM-007 | DOCX abre sem erro |
| UT-RSM-008 | Template mantém uma coluna |
| UT-RSM-009 | Datas inconsistentes reduzem formatação |
| UT-RSM-010 | Score muda ao alterar vaga-alvo |

### 5.6 Matching — `UT-MTC`

| ID | Caso |
|---|---|
| UT-MTC-001 | Soma dos pesos = 1,0 |
| UT-MTC-002 | Score limitado a 100 |
| UT-MTC-003 | Hard filter de skill obrigatória reprova |
| UT-MTC-004 | Atributos protegidos não alteram score |
| UT-MTC-005 | Localização remota pontua 100 |
| UT-MTC-006 | Salário acima de 20% zera dimensão |
| UT-MTC-007 | Formação acima da exigida pontua 100 |
| UT-MTC-008 | Idiomas ausentes zeram dimensão |
| UT-MTC-009 | Bônus limitado a 10 |
| UT-MTC-010 | Breakdown contém evidências |

### 5.7 Billing — `UT-BIL`

| ID | Caso |
|---|---|
| UT-BIL-001 | Limite de vagas do plano é aplicado |
| UT-BIL-002 | Upgrade libera limite imediatamente |
| UT-BIL-003 | Downgrade vale no próximo ciclo |
| UT-BIL-004 | Cancelamento mantém acesso até o fim |
| UT-BIL-005 | Crédito não é consumido em falha de IA |
| UT-BIL-006 | Webhook duplicado é idempotente |
| UT-BIL-007 | Inadimplência > 15 dias suspende escrita |
| UT-BIL-008 | Trial expira e bloqueia features pagas |

### 5.8 LGPD — `UT-AUD`

| ID | Caso |
|---|---|
| UT-AUD-001 | Exportação inclui consentimentos |
| UT-AUD-002 | Exclusão anonimiza candidaturas |
| UT-AUD-003 | Retenção expira talent pool |
| UT-AUD-004 | Auditoria é append-only |
| UT-AUD-005 | Dado sensível não aparece em log |
| UT-AUD-006 | Revogação impede novo uso |
| UT-AUD-007 | Prazo de 15 dias é calculado |
| UT-AUD-008 | Menor de 16 exige representante |

---

## 6. Testes de integração

### 6.1 Infraestrutura

- Testcontainers PostgreSQL 17 com extensões.
- Respawn para limpar entre testes.
- Seed mínimo por teste.
- `WebApplicationFactory` para API.
- Fake de e-mail, storage, IA e Asaas.

### 6.2 Casos

| ID | Caso |
|---|---|
| IT-API-001 | Cadastro + verificação + login |
| IT-API-002 | CRUD de empresa com endereço geocodificado |
| IT-API-003 | Criar vaga + publicar + landing pública |
| IT-API-004 | Candidatura com respostas de triagem |
| IT-API-005 | Pipeline com transições e timeline |
| IT-API-006 | Entrevista + feedback |
| IT-API-007 | Proposta + aceite + contratação |
| IT-API-008 | Currículo PDF/DOCX gerado |
| IT-API-009 | Busca full-text + filtros |
| IT-API-010 | Matching com breakdown |
| IT-API-011 | Checkout + webhook + limites |
| IT-API-012 | Exportação CSV assíncrona |
| IT-API-013 | Notificações e preferências |
| IT-API-014 | Upload com URL assinada |
| IT-API-015 | Webhook de saída assinado |

### 6.3 Persistência

| ID | Caso |
|---|---|
| IT-DB-001 | RLS bloqueia empresa B |
| IT-DB-002 | RLS permite SuperAdmin |
| IT-DB-003 | Candidato só vê a si |
| IT-DB-004 | Query filter do EF funciona |
| IT-DB-005 | Índices usados nas queries quentes |
| IT-DB-006 | Migrations aplicam do zero |
| IT-DB-007 | Seeds idempotentes |
| IT-DB-008 | Partição é criada |
| IT-DB-009 | Retenção anonimiza |
| IT-DB-010 | Full-text atualiza no trigger |

### 6.4 Segurança

| ID | Caso |
|---|---|
| IT-SEC-001 | IDOR em empresa |
| IT-SEC-002 | IDOR em vaga |
| IT-SEC-003 | IDOR em candidatura |
| IT-SEC-004 | IDOR em currículo |
| IT-SEC-005 | Viewer tentando escrita |
| IT-SEC-006 | Ex-membro após remoção |
| IT-SEC-007 | Token de empresa A em rota B |
| IT-SEC-008 | `company_id` forjado no corpo |
| IT-SEC-009 | Upload de executável |
| IT-SEC-010 | SSRF em webhook |
| IT-SEC-011 | Rate limit de login |
| IT-SEC-012 | CSRF em mutação |
| IT-SEC-013 | XSS em descrição de vaga |
| IT-SEC-014 | SQL injection em busca |
| IT-SEC-015 | Enumeração de e-mail |
| IT-SEC-016 | Refresh token reutilizado |
| IT-SEC-017 | Impersonation não escreve |
| IT-SEC-018 | Ação de SuperAdmin auditada |

---

## 7. E2E (Playwright)

### 7.1 Fluxos

| ID | Fluxo | Critério |
|---|---|---|
| E2E-01 | Empresa cria conta, empresa, publica vaga e vê landing | Vaga no ar em < 10 min |
| E2E-02 | Visitante vê landing, cadastra, volta à vaga e candidata | Candidatura registrada |
| E2E-03 | Recrutador move pipeline, agenda entrevista e envia proposta | Status atualizado |
| E2E-04 | Candidato aceita proposta | Contratação registrada |
| E2E-05 | Gestor multiempresa troca contexto | Dados isolados |
| E2E-06 | Candidato gera currículo ATS e exporta PDF | Score e arquivo |
| E2E-07 | Candidato importa currículo e revisa | Dados extraídos |
| E2E-08 | SuperAdmin modera vaga denunciada | Decisão auditada |
| E2E-09 | Owner assina plano e limites mudam | Assinatura ativa |
| E2E-10 | Candidato solicita exportação LGPD | Pacote disponível |
| E2E-11 | Navegação por teclado no cadastro | Sem armadilha de foco |
| E2E-12 | Layout mobile 390px no fluxo de candidatura | Sem overflow |

### 7.2 Boas práticas

- `data-testid` estável.
- Sem dependência de ordem.
- Seed via API.
- Screenshot em falha.
- Trace e vídeo em CI.
- Retry apenas para flakiness conhecida.
- Testes em Chromium e WebKit.

---

## 8. Testes de contrato

- OpenAPI 3.0 como fonte.
- Schemathesis em todos os endpoints.
- Validar status, schema e headers.
- Detectar campos obrigatórios ausentes.
- Comparar breaking changes no CI.
- Versionamento e depreciação.

---

## 9. Performance

### 9.1 Metas

| Cenário | p95 | Erros |
|---|---|---|
| Busca de vagas | 400 ms | < 0,1% |
| Lista de candidaturas | 300 ms | < 0,1% |
| Dashboard | 800 ms | < 0,5% |
| Candidatura | 500 ms | < 0,1% |
| Landing page (LCP) | 2,5 s | — |

### 9.2 Cenários k6

| ID | Cenário | Carga |
|---|---|---|
| PERF-01 | Busca pública | 200 VUs / 5 min |
| PERF-02 | Lista de vagas | 100 VUs / 5 min |
| PERF-03 | Candidatura | 50 VUs / 5 min |
| PERF-04 | Dashboard | 50 VUs / 5 min |
| PERF-05 | Matching | 20 VUs / 5 min |

### 9.3 Critérios

- Sem erro 5xx.
- p95 dentro da meta.
- Banco < 70% de CPU.
- Sem lock contention.
- Memória estável.

### 9.4 Frontend

- Lighthouse CI: performance ≥ 90 nas públicas.
- LCP, INP e CLS no orçamento.
- Bundle < 250 KB gzip no público.
- Imagens otimizadas.

---

## 10. Segurança

- OWASP ZAP baseline semanal.
- Pentest antes do GA.
- Testes de IDOR em todo recurso.
- Fuzzing de uploads.
- Teste de prompt injection.
- Teste de rate limit.
- Teste de headers.
- Teste de dependências (SCA).
- Teste de segredos (gitleaks).

---

## 11. Acessibilidade e UX

- axe-core no CI (zero violações críticas).
- Navegação por teclado.
- Leitor de tela (NVDA/VoiceOver).
- Contraste.
- Foco visível.
- Textos alternativos.
- Formulários com labels e erros.
- `prefers-reduced-motion`.
- Teste manual por tela crítica.

---

## 12. Dados de teste

### 12.1 Personas

- `empresa-alpha` (owner, 3 vagas, 20 candidaturas).
- `empresa-beta` (owner, 1 vaga, 5 candidaturas).
- `consultoria` (owner em 3 empresas).
- `recrutador` (recruiter).
- `viewer`.
- `candidato-ana` (perfil completo).
- `candidato-diego` (perfil mínimo).
- `superadmin`.

### 12.2 Regras

- Nunca usar dados reais de produção.
- Gerar com Faker em pt-BR.
- CPF/CNPJ válidos sintéticos.
- E-mails `@example.test`.
- Imagens livres.
- Limpar entre testes.

### 12.3 Factories

```csharp
var company = new CompanyFactory().WithName("Acme").Create();
var job = new JobFactory(company).Published().WithSkills("C#", ".NET").Create();
var candidate = new CandidateFactory().WithExperience(3).Create();
var application = new ApplicationFactory(job, candidate).Create();
```

---

## 13. CI/CD

```yaml
name: ci
on: [push, pull_request]
jobs:
  backend:
    steps:
      - checkout
      - setup-dotnet 10
      - restore
      - build --configuration Release
      - test --collect:"XPlat Code Coverage"
      - coverage-report
  frontend:
    steps:
      - checkout
      - setup-node 22
      - pnpm install --frozen-lockfile
      - pnpm lint
      - pnpm typecheck
      - pnpm test
      - pnpm build
  e2e:
    needs: [backend, frontend]
    steps:
      - docker compose up -d
      - pnpm playwright test
      - upload artifacts
  security:
    steps:
      - gitleaks
      - dependency-check
      - zap-baseline
```

### 13.1 Gates

- Build quebrado bloqueia merge.
- Cobertura < meta bloqueia.
- Teste de isolamento falhando bloqueia.
- Vulnerabilidade crítica bloqueia.
- axe crítico bloqueia.

---

## 14. Rastreabilidade

| Requisito | Testes |
|---|---|
| RF-IAM-001..015 | UT-IAM, IT-API-001, E2E-01/02 |
| RF-COM-001..018 | UT-COM, IT-API-002, E2E-05 |
| RF-JOB-001..025 | UT-JOB, IT-API-003, E2E-01 |
| RF-ATS-001..019 | UT-ATS, IT-API-004/005, E2E-03 |
| RF-RSM-001..015 | UT-RSM, IT-API-008, E2E-06/07 |
| RF-MTC-001..010 | UT-MTC, IT-API-010 |
| RF-BIL-001..013 | UT-BIL, IT-API-011, E2E-09 |
| RF-AUD-001..009 | UT-AUD, IT-DB-009, E2E-10 |
| RNF-06/07 | IT-SEC-001..018 |
| RNF-08 | A11y + E2E-11 |

---

## 15. Documentos relacionados

- [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md)
- [documento_HireBridge.md](documento_HireBridge.md)
- [API_REFERENCE.md](API_REFERENCE.md)
- [SECURITY.md](SECURITY.md)
- [IA_E_MATCHING.md](IA_E_MATCHING.md)
- [DEPLOY.md](DEPLOY.md)
