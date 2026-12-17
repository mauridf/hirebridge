# Arquitetura — HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Público:** engenharia, DevOps, segurança e product engineering.

---

## 1. Objetivo

Descrever a arquitetura do HireBridge: contexto, containers, componentes, módulos, padrões (Clean Architecture, DDD, CQRS, eventos), multi-tenancy, autenticação, IA, busca, armazenamento, observabilidade, performance e decisões arquiteturais.

---

## 2. Escopo

**Cobre:** backend .NET 10, frontend Next.js 16, banco PostgreSQL 17, storage S3-compatible, IA, jobs assíncronos, deploy e operação.

**Não cobre:** detalhes de DDL (ver [MODELAGEM_BANCO.md](MODELAGEM_BANCO.md)), contratos de API (ver [API_REFERENCE.md](API_REFERENCE.md)) e controles de segurança em profundidade (ver [SECURITY.md](SECURITY.md)).

---

## 3. Contexto (C4 — Nível 1)

```mermaid
C4Context
    title HireBridge — Contexto

    Person(gestor, "Gestor de Vagas", "Representa uma ou mais empresas")
    Person(candidato, "Candidato", "Busca oportunidades e currículo ATS")
    Person(admin, "SuperAdmin", "Dono do sistema")
    Person(visitante, "Visitante", "Acessa landing pages públicas")

    System(hirebridge, "HireBridge", "Plataforma de recrutamento B2B + B2C")

    System_Ext(asaas, "Asaas", "Pagamentos")
    System_Ext(openai, "OpenAI / Groq", "IA generativa")
    System_Ext(maps, "OpenStreetMap / Nominatim", "Mapas e geocoding")
    System_Ext(email, "Resend / Brevo", "E-mail transacional")
    System_Ext(cep, "ViaCEP / BrasilAPI", "CEP")
    System_Ext(storage, "Cloudflare R2 / MinIO", "Arquivos")

    Rel(gestor, hirebridge, "Gerencia vagas, candidatos e landing pages")
    Rel(candidato, hirebridge, "Perfil, currículo e candidaturas")
    Rel(admin, hirebridge, "Cockpit e administração")
    Rel(visitante, hirebridge, "Landing pages e vagas")

    Rel(hirebridge, asaas, "Assinaturas e faturas")
    Rel(hirebridge, openai, "Geração e análise")
    Rel(hirebridge, maps, "Geocoding e mapa")
    Rel(hirebridge, email, "Notificações")
    Rel(hirebridge, cep, "Consulta de CEP")
    Rel(hirebridge, storage, "Uploads e documentos")
```

### 3.1 Atores

| Ator | Canal | Autenticação |
|---|---|---|
| Gestor | Web app `/empresa` | Sim |
| Candidato | Web app `/app` e páginas públicas | Sim |
| SuperAdmin | Web app `/admin` | Sim + MFA |
| Visitante | Páginas públicas | Não |

### 3.2 Sistemas externos

| Sistema | Criticidade | Fallback |
|---|---|---|
| Asaas | Alta | Fila de reconciliação e cobrança manual |
| OpenAI | Média | Groq → Ollama → mensagem de indisponibilidade |
| Nominatim | Média | Coordenadas manuais |
| ViaCEP | Baixa | Preenchimento manual |
| E-mail | Alta | Retry e fila |
| R2/MinIO | Alta | Erro claro; sem perda de metadados |

---

## 4. Containers (C4 — Nível 2)

```mermaid
C4Container
    title HireBridge — Containers

    Person(user, "Usuário", "Gestor, candidato ou admin")

    Container(web, "Web", "Next.js 16", "SSR, BFF, UI, SEO")
    Container(api, "API", ".NET 10", "REST, auth, regras, OpenAPI")
    Container(worker, "Worker", ".NET 10", "Jobs, outbox, e-mails, PDFs")
    ContainerDb(db, "PostgreSQL 17", "PostgreSQL", "Dados, pgvector, RLS")
    ContainerDb(cache, "Redis 7", "Redis", "Cache e rate limit (opcional)")
    ContainerDb(storage, "Object Storage", "R2/MinIO", "Arquivos")
    Container(ai, "AI Gateway", "Módulo da API", "Provedores e limites")

    Rel(user, web, "HTTPS")
    Rel(web, api, "HTTPS/JSON · cookies httpOnly")
    Rel(api, db, "EF Core + Dapper")
    Rel(api, cache, "Cache")
    Rel(api, storage, "S3 API")
    Rel(api, ai, "Chamadas internas")
    Rel(worker, db, "Jobs e outbox")
    Rel(worker, storage, "PDFs e arquivos")
    Rel(worker, email, "E-mails e digests")
```

### 4.1 Responsabilidades

| Container | Responsabilidade | Não faz |
|---|---|---|
| **Web** | UI, SSR/ISR, BFF, cookies, SEO, design system | Regra de negócio crítica |
| **API** | Casos de uso, validação, autorização, persistência, OpenAPI | Renderizar UI |
| **Worker** | Jobs, outbox, e-mails, PDFs, agregações, retenção | Atender HTTP de usuário |
| **PostgreSQL** | Dados, RLS, full-text, vetores, agregações | Lógica de aplicação |
| **Redis** | Cache, rate limit, locks | Fonte de verdade |
| **Storage** | Arquivos e documentos | Banco de dados |

### 4.2 Fluxo de uma requisição

```mermaid
sequenceDiagram
    participant B as Browser
    participant W as Next.js (BFF)
    participant A as API .NET
    participant D as PostgreSQL
    participant R as Redis

    B->>W: GET /empresa/vagas (cookie)
    W->>W: Valida sessão (cookie httpOnly)
    W->>A: GET /api/v1/companies/{id}/jobs (Bearer interno)
    A->>R: Rate limit / cache
    A->>A: Autentica, valida membership, define contexto
    A->>D: SET app.company_id; SELECT com RLS
    D-->>A: Linhas isoladas
    A-->>W: JSON
    W-->>B: HTML/stream
```

---

## 5. Componentes (C4 — Nível 3)

```mermaid
flowchart TB
    subgraph API[HireBridge.Api]
        MW[Middlewares<br/>correlation, auth, tenant, erro]
        EP[Endpoints minimal API]
        MED[MediatR pipeline<br/>validação, log, transação]
    end

    subgraph APP[HireBridge.Application]
        UC[Casos de uso / Handlers]
        VAL[Validators]
        DTO[DTOs e contratos]
        PORT[Portas: IA, e-mail, storage, pagamento]
    end

    subgraph DOM[HireBridge.Domain]
        AGG[Agregados e entidades]
        VO[Value Objects]
        EV[Eventos de domínio]
        ENUM[Enums e políticas]
    end

    subgraph INF[HireBridge.Infrastructure]
        EF[EF Core + mappings]
        REP[Repositórios]
        EXT[Integrações externas]
        OUT[Outbox]
    end

    EP --> MED --> UC --> AGG
    UC --> PORT
    UC --> REP
    REP --> EF
    INF --> DOM
    APP --> DOM
```

### 5.1 Estrutura de pastas

```text
src/
├── HireBridge.Domain/
│   ├── Common/            # Entity, AggregateRoot, ValueObject, IDomainEvent
│   ├── Identity/
│   ├── Companies/
│   ├── Jobs/
│   ├── Candidates/
│   ├── Applications/
│   ├── Resumes/
│   ├── Ai/
│   ├── Billing/
│   └── Admin/
├── HireBridge.Application/
│   ├── Common/            # Behaviors, Result, PagedResult
│   ├── Identity/
│   ├── Companies/
│   ├── Jobs/
│   ├── Applications/
│   ├── Candidates/
│   ├── Resumes/
│   ├── Ai/
│   ├── Billing/
│   └── Admin/
├── HireBridge.Infrastructure/
│   ├── Persistence/       # DbContext, configurations, migrations
│   ├── Identity/          # JWT, hashing, MFA
│   ├── Storage/
│   ├── Email/
│   ├── Ai/
│   ├── Payments/
│   ├── Geocoding/
│   └── Jobs/
├── HireBridge.Api/
│   ├── Endpoints/
│   ├── Middlewares/
│   ├── Filters/
│   └── Program.cs
└── HireBridge.Worker/
    ├── Jobs/
    └── Program.cs

web/
├── app/
│   ├── (public)/
│   ├── (auth)/
│   ├── (candidate)/app/
│   ├── (company)/empresa/
│   └── (admin)/admin/
├── components/
├── lib/
└── styles/
```

### 5.2 Regra de dependência

```text
Api → Application → Domain
Infrastructure → Application → Domain
Worker → Application → Domain
```

- `Domain` não depende de nada.
- `Application` depende apenas de `Domain` e de abstrações.
- `Infrastructure` implementa as portas.
- `Api` e `Worker` são composition roots.

---

## 6. Monólito Modular

### 6.1 Por que não microsserviços

| Critério | Monólito modular | Microsserviços |
|---|---|---|
| Time pequeno | ✅ | ❌ |
| Deploy | ✅ simples | ❌ complexo |
| Transações | ✅ ACID | ❌ sagas |
| Custo | ✅ baixo | ❌ alto |
| Evolução | ✅ módulos | ✅ independência |

**Decisão:** monólito modular com fronteiras claras. Se um módulo precisar escalar, ele é extraído depois (ex.: IA ou busca).

### 6.2 Módulos e dependências

```mermaid
flowchart LR
    IAM[IAM] --> COM[Companies]
    COM --> JOB[Jobs]
    JOB --> ATS[ATS]
    ATS --> ITV[Interviews & Offers]
    CND[Candidates] --> ATS
    CND --> RSM[Resumes]
    JOB --> MTC[Matching]
    MTC --> AI[AI]
    JOB --> PUB[Public Pages]
    COM --> PUB
    ATS --> ANA[Analytics]
    JOB --> ANA
    BIL[Billing] --> IAM
    ADM[Admin] --> *
    NTF[Notifications] --> *
    INT[Integrations] --> *
```

Regras:

- Módulos se comunicam por **casos de uso** ou **eventos**, nunca por repositório de outro módulo.
- Cada módulo tem seu schema ou prefixo de tabela.
- Dados compartilhados são expostos por contratos (`ICompanyDirectory`, `ICandidateDirectory`).
- Não há `JOIN` entre schemas na camada de aplicação; leituras cross-module usam views.

---

## 7. Clean Architecture

### 7.1 Camadas

| Camada | Contém | Pode depender de |
|---|---|---|
| **Domain** | Entidades, VOs, eventos, regras | Nada |
| **Application** | Casos de uso, DTOs, validators, portas | Domain |
| **Infrastructure** | EF, integrações, jobs, storage | Application, Domain |
| **Api** | Endpoints, middlewares, DI | Application, Infrastructure |
| **Worker** | Jobs, consumers | Application, Infrastructure |

### 7.2 Padrões aplicados

- **Result pattern** para erros de negócio (sem exceptions para fluxo).
- **Pipeline behaviors** do MediatR: validação, logging, transação, idempotência.
- **ProblemDetails** para erros HTTP.
- **Repositórios** apenas para agregados; consultas usam Dapper.
- **DTOs** nunca expõem entidades.
- **Validação** com FluentValidation na borda e no domínio.
- **Mapeamento** manual ou Mapster (sem AutoMapper pesado).

### 7.3 Exemplo de caso de uso

```csharp
public sealed record PublishJobCommand(Guid JobId, Guid CompanyId, Guid UserId)
    : IRequest<Result<JobPublishedDto>>;

public sealed class PublishJobHandler(
    IJobRepository jobs,
    ICompanyMembershipService memberships,
    IUnitOfWork uow,
    IOutbox outbox)
    : IRequestHandler<PublishJobCommand, Result<JobPublishedDto>>
{
    public async Task<Result<JobPublishedDto>> Handle(PublishJobCommand cmd, CancellationToken ct)
    {
        await memberships.EnsureRoleAsync(cmd.UserId, cmd.CompanyId, CompanyRole.Admin, ct);

        var job = await jobs.GetForUpdateAsync(cmd.JobId, cmd.CompanyId, ct);
        if (job is null)
            return Result<JobPublishedDto>.NotFound("JOB_NOT_FOUND");

        var publish = job.Publish(DateTime.UtcNow);
        if (publish.IsFailure)
            return Result<JobPublishedDto>.Failure(publish.Error);

        await uow.SaveChangesAsync(ct);
        await outbox.EnqueueAsync(new JobPublished(job.Id, job.CompanyId), ct);

        return JobPublishedDto.From(job);
    }
}
```

---

## 8. DDD

### 8.1 Contextos delimitados

| Contexto | Agregados | Value Objects |
|---|---|---|
| Identity | User, Session, Consent | Email, PasswordHash, Phone |
| Companies | Company, Membership, Invitation | Address, Document, Slug |
| Jobs | Job, JobStage, ScreeningQuestion | SalaryRange, JobLocation |
| Candidates | CandidateProfile, Resume | SkillLevel, DateRange, Language |
| Applications | Application, Interview, Offer | MatchScore, Scorecard, OfferTerms |
| Billing | Subscription, Invoice, CreditLedger | Money, PlanLimit |
| AI | AiRun, AiArtifact | PromptContext, UsageCost |
| Admin | ModerationCase, LgpdRequest, FeatureFlag | AuditDiff |

### 8.2 Agregados e invariantes

**Job**

- Só publica se `IsReadyForPublication()`.
- Não pode mudar de empresa.
- `Close()` preserva candidaturas.
- `Pause()` não apaga link público.
- Etapas ordenadas e sem duplicidade.

**Application**

- Transições válidas: `received → screening → interview → offer → hired`.
- Não volta de `hired`.
- `Reject(reason)` exige motivo.
- `Withdraw()` apenas pelo candidato.
- Evento a cada transição.

**Company**

- Slug único global.
- `Suspend()` bloqueia escrita.
- `Delete()` é soft e despublica.

**Resume**

- Pertence ao candidato.
- Score calculado a partir do conteúdo.
- Exportação imutável (snapshot).

### 8.3 Exemplo de agregado

```csharp
public sealed class Job : AggregateRoot
{
    public Guid CompanyId { get; private set; }
    public string Title { get; private set; } = default!;
    public JobStatus Status { get; private set; }
    public SalaryRange? Salary { get; private set; }
    public JobLocation Location { get; private set; } = default!;
    private readonly List<JobStage> _stages = [];
    public IReadOnlyList<JobStage> Stages => _stages;

    public Result Publish(DateTime now)
    {
        if (Status is not (JobStatus.Draft or JobStatus.Paused))
            return Result.Failure("JOB_INVALID_TRANSITION");

        if (string.IsNullOrWhiteSpace(Title) || _stages.Count == 0)
            return Result.Failure("JOB_NOT_READY");

        Status = JobStatus.Published;
        PublishedAt ??= now;
        AddDomainEvent(new JobPublished(Id, CompanyId));
        return Result.Success();
    }
}
```

---

## 9. CQRS

### 9.1 Separação

- **Escrita:** MediatR + EF Core + agregados + transação + outbox.
- **Leitura:** Dapper + queries otimizadas + cache + projeções.

Não há dois bancos; é CQRS lógico.

### 9.2 Exemplo de query

```sql
-- Dashboard da empresa (últimos 30 dias)
SELECT
  COUNT(*) FILTER (WHERE status = 'published')                AS active_jobs,
  COUNT(a.id)                                                  AS applications,
  COUNT(a.id) FILTER (WHERE a.status = 'hired')                AS hires,
  ROUND(AVG(EXTRACT(EPOCH FROM (a.hired_at - a.applied_at))/86400)::numeric, 1) AS avg_days_to_hire
FROM job.jobs j
LEFT JOIN ats.applications a ON a.job_id = j.id AND a.applied_at >= now() - interval '30 days'
WHERE j.company_id = @companyId;
```

### 9.3 Consistência

- Escrita: forte (ACID).
- Leitura de dashboard: eventual (cache 5 min).
- Matching e analytics: eventual (jobs).
- Notificações: eventual (outbox).

---

## 10. Event-Driven

### 10.1 Outbox transacional

```text
BEGIN
  UPDATE application SET stage = ...
  INSERT application_events (...)
  INSERT outbox_messages (event)
COMMIT
  → Worker lê outbox
  → Publica handlers (e-mail, analytics, matching)
  → Marca processado
```

### 10.2 Contrato de evento

```json
{
  "id": "0192f...",
  "type": "ApplicationStageChanged",
  "version": 1,
  "occurredAt": "2026-12-11T14:00:00Z",
  "companyId": "...",
  "actorId": "...",
  "payload": {
    "applicationId": "...",
    "from": "screening",
    "to": "interview",
    "stageId": "..."
  }
}
```

### 10.3 Garantias

- At-least-once.
- Handler idempotente por `event.id`.
- Dead-letter após 10 tentativas.
- Monitoramento de atraso.
- Versionamento de schema.

---

## 11. Multi-Tenancy

### 11.1 Camadas de isolamento

1. **Token:** `company_id` + `role`.
2. **Middleware:** valida membership e injeta `TenantContext`.
3. **EF Core:** query filter global.
4. **PostgreSQL:** RLS.
5. **Testes:** IDOR automatizado.

### 11.2 TenantContext

```csharp
public sealed record TenantContext(
    Guid UserId,
    Guid? CompanyId,
    CompanyRole? Role,
    bool IsSuperAdmin);
```

### 11.3 Filtro global

```csharp
protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    foreach (var entity in modelBuilder.Model.GetEntityTypes())
    {
        if (typeof(ITenantEntity).IsAssignableFrom(entity.ClrType))
        {
            var method = typeof(HireBridgeDbContext)
                .GetMethod(nameof(SetTenantFilter), BindingFlags.NonPublic | BindingFlags.Instance)!
                .MakeGenericMethod(entity.ClrType);
            method.Invoke(this, null);
        }
    }
}

private void SetTenantFilter<T>( ) where T : class, ITenantEntity
{
    var tenant = _tenantContextAccessor.Current;
    QueryFilter<T>(e => tenant.IsSuperAdmin || e.CompanyId == tenant.CompanyId);
}
```

### 11.4 RLS

```sql
ALTER TABLE job.jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY jobs_tenant_isolation ON job.jobs
USING (
  current_setting('app.is_superadmin', true) = 'true'
  OR company_id = current_setting('app.company_id', true)::uuid
);
```

A aplicação executa, por requisição:

```sql
SET LOCAL app.user_id = '...';
SET LOCAL app.company_id = '...';
SET LOCAL app.is_superadmin = 'false';
```

### 11.5 SuperAdmin

- `is_superadmin = true` ignora RLS.
- Requer MFA.
- Toda consulta cross-tenant é auditada.
- Impersonation usa `app.impersonated_by` e é read-only.

### 11.6 Candidato

- Vê apenas `user_id = app.user_id`.
- Empresa vê candidato apenas via `applications` ou `talent_pool` com consentimento.
- Views `security_barrier` para joins seguros.

---

## 12. Identidade e Autenticação

### 12.1 Fluxo de login

```mermaid
sequenceDiagram
    participant U as Usuário
    participant W as Web/BFF
    participant A as API
    participant D as PostgreSQL

    U->>W: POST /entrar (email, senha)
    W->>A: POST /api/v1/auth/login
    A->>D: Busca usuário + verifica Argon2id
    alt MFA habilitado
        A-->>W: 202 mfa_required + challenge
        W-->>U: Pede código TOTP
        U->>W: Código
        W->>A: POST /auth/mfa/verify
    end
    A->>D: Cria sessão + refresh hash
    A-->>W: access token + refresh (Set-Cookie)
    W-->>U: Redireciona por persona
```

### 12.2 Tokens

| Token | Formato | Duração | Armazenamento |
|---|---|---|---|
| Access | JWT RS256 | 15 min | Memória/cookie |
| Refresh | Opaco 256 bits | 7 dias | Cookie httpOnly + hash no banco |
| Intent | JWT assinado | 30 min | Query/URL |
| Convite | Opaco | 7 dias | Hash no banco |
| Reset | Opaco | 30 min | Hash no banco |
| Verificação | Opaco | 24h | Hash no banco |

### 12.3 Claims

```json
{
  "sub": "user-id",
  "email": "user@example.com",
  "role": "recruiter",
  "company_id": "company-id",
  "is_superadmin": false,
  "session_id": "session-id",
  "iat": 1765000000,
  "exp": 1765000900
}
```

### 12.4 BFF

- O browser nunca guarda token em `localStorage`.
- Cookies `hb_at` e `hb_rt` são `httpOnly`, `Secure`, `SameSite=Lax`.
- Rotas do Next validam sessão e renovam token.
- CSRF: double-submit cookie + `Origin` check.
- Logout limpa cookies e revoga refresh.

---

## 13. Landing Pages e SEO

### 13.1 Renderização

- `generateStaticParams` para empresas populares (ISR 10 min).
- `revalidate` após publicar/editar vaga.
- Fallback SSR para o restante.
- Streaming e Suspense para listas.

### 13.2 Estrutura de URL

```text
/                          → marketing
/vagas                     → busca pública
/vagas/{slug}              → detalhe da vaga
/empresas/{slug}           → landing da empresa
/p/{slug}                  → perfil público do candidato
```

### 13.3 Dados estruturados

```json
{
  "@context": "https://schema.org",
  "@type": "JobPosting",
  "title": "Desenvolvedor Backend .NET",
  "description": "...",
  "datePosted": "2026-12-11",
  "validThrough": "2027-01-10",
  "employmentType": "FULL_TIME",
  "hiringOrganization": { "@type": "Organization", "name": "Acme" },
  "jobLocation": {
    "@type": "Place",
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "São Paulo",
      "addressRegion": "SP",
      "addressCountry": "BR"
    }
  },
  "baseSalary": {
    "@type": "MonetaryAmount",
    "currency": "BRL",
    "value": { "@type": "QuantitativeValue", "minValue": 8000, "maxValue": 12000, "unitText": "MONTH" }
  }
}
```

### 13.4 Performance

- Imagens `next/image` com AVIF/WebP.
- Fontes com `display: swap` e subset.
- Critical CSS inline.
- Cache CDN.
- Sem JS desnecessário nas páginas públicas.
- Analytics first-party e leve.

---

## 14. Currículos e Documentos

```mermaid
flowchart LR
    A[Perfil do candidato] --> B[ResumeBuilder]
    B --> C[HTML preview]
    B --> D[QuestPDF]
    B --> E[OpenXML]
    D --> F[PDF]
    E --> G[DOCX]
    F --> H[Storage]
    G --> H
    H --> I[URL assinada]
```

- **Fonte:** dados estruturados do perfil, não texto livre.
- **Render:** HTML para preview; QuestPDF para PDF; OpenXML para DOCX.
- **Fila:** geração assíncrona com status (`pending`, `processing`, `ready`, `failed`).
- **Cache:** hash do conteúdo + template; reutiliza arquivo se não mudou.
- **Segurança:** arquivo privado, URL assinada de 15 min, antivírus.
- **ATS:** texto selecionável, sem imagens, uma coluna, headings padrão.
- **Versionamento:** cada geração é uma versão imutável.

---

## 15. Arquitetura de IA

```mermaid
flowchart TB
    subgraph API
        AIC[AiController]
        AIS[AiService]
        POL[Policy & Guardrails]
        QUOTA[Quota/Credit Service]
        CACHE[Cache de respostas]
    end

    subgraph Gateway
        ROUTER[Provider Router]
        OAI[OpenAI]
        GROQ[Groq]
        OLL[Ollama]
    end

    AIC --> AIS
    AIS --> POL
    AIS --> QUOTA
    AIS --> CACHE
    AIS --> ROUTER
    ROUTER --> OAI
    ROUTER --> GROQ
    ROUTER --> OLL
```

### 15.1 Contrato

```csharp
public interface ILlmProvider
{
    string Name { get; }
    Task<LlmResponse> CompleteAsync(LlmRequest request, CancellationToken ct);
    Task<float[]> EmbedAsync(string text, CancellationToken ct);
}
```

### 15.2 Pipeline

1. Valida permissão e crédito.
2. Sanitiza PII e atributos protegidos.
3. Monta prompt com template versionado.
4. Verifica cache (hash).
5. Chama provedor com timeout de 30s.
6. Valida saída (JSON schema quando aplicável).
7. Registra tokens, custo, latência e status.
8. Devolve rascunho + `artifactId`.

### 15.3 Resiliência

- Retry 2x com backoff em 429/5xx.
- Fallback OpenAI → Groq → Ollama.
- Circuit breaker por provedor.
- Falha não consome crédito.
- Mensagem clara ao usuário.

### 15.4 Privacidade

- Não enviar e-mail/telefone se não necessário.
- Não enviar atributos protegidos.
- Provedores com DPA e no-training.
- Log sem prompt completo.
- Retenção de artefatos configurável.

Detalhamento em [IA_E_MATCHING.md](IA_E_MATCHING.md).

---

## 16. Busca e Matching

### 16.1 Busca de vagas

```sql
SELECT j.*, ts_rank(j.search_vector, query) AS rank
FROM job.jobs j, websearch_to_tsquery('portuguese', @q) query
WHERE j.status = 'published'
  AND j.search_vector @@ query
  AND (@remote IS NULL OR j.work_model = @remote)
ORDER BY rank DESC, j.published_at DESC
LIMIT 20;
```

- `tsvector` gerado por trigger a partir de título, descrição, skills e empresa.
- `pg_trgm` para tolerância a erro.
- `pgvector` para busca semântica (`embedding <=> query_embedding`).
- Hybrid: `0.6 * text_rank + 0.4 * vector_similarity`.

### 16.2 Matching

- Hard filters em SQL.
- Score em C# com pesos.
- Embeddings para similaridade semântica de cargo/descrição.
- Cache por `(candidate_id, job_id, updated_at)`.
- Recalculo em background.

Detalhamento em [IA_E_MATCHING.md](IA_E_MATCHING.md).

---

## 17. Storage e Uploads

### 17.1 Fluxo

```mermaid
sequenceDiagram
    participant C as Cliente
    participant A as API
    participant S as Storage

    C->>A: POST /uploads/intent (tipo, tamanho)
    A->>A: Valida plano, tipo, tamanho
    A-->>C: URL pré-assinada + fileId
    C->>S: PUT arquivo
    C->>A: POST /uploads/{fileId}/complete
    A->>S: HEAD + checksum
    A->>A: Enfileira antivírus
    A-->>C: fileId pronto (ou pending)
```

### 17.2 Regras

- Buckets privados.
- Tipos: PDF, DOCX, PNG, JPG, WebP.
- Tamanho: 10 MB (currículo), 5 MB (imagem).
- Nome sanitizado; chave UUID.
- URL assinada de 15 min.
- Antivírus (ClamAV) e verificação de MIME real.
- Sem execução de conteúdo.
- Exclusão lógica + purga.

---

## 18. Observabilidade

### 18.1 Pilares

| Pilar | Implementação |
|---|---|
| Logs | Serilog JSON → Seq/Loki |
| Métricas | OpenTelemetry → Prometheus/Grafana |
| Traces | OpenTelemetry (API, EF, HTTP, IA) |
| Erros | Sentry |
| Uptime | Better Stack |
| Negócio | Cockpit + alertas |

### 18.2 Convenções

- `X-Request-Id` gerado/propagado.
- `trace_id` e `span_id`.
- Logs com `user_id`, `company_id`, `route`, `status`, `duration_ms`.
- Nunca logar senha, token, currículo ou PII completa.
- Amostragem de traces configurável.

### 18.3 Dashboards

- Latência p50/p95/p99 por rota.
- Taxa de erro por status.
- Throughput.
- Fila de jobs.
- Cache hit ratio.
- Custo de IA.
- Logins, cadastros e candidaturas.

---

## 19. Performance e Capacidade

### 19.1 Metas

| Item | Meta |
|---|---|
| API p95 | < 300 ms |
| Busca p95 | < 400 ms |
| Dashboard p95 | < 800 ms |
| LCP | < 2,5 s |
| INP | < 200 ms |
| CLS | < 0,1 |
| Uptime | 99,5% (MVP) / 99,9% (Scale) |

### 19.2 Técnicas

- Índices compostos e parciais.
- Paginação por cursor.
- Projeções e views materializadas.
- Cache de 5 min em dashboards.
- Compressão Brotli.
- CDN para assets.
- Pool de conexões.
- Async I/O.
- Batching de notificações.
- Processamento assíncrono de PDF/IA.

### 19.3 Limites

- 100 req/min por usuário; 30 req/min em IA.
- 60 req/min por IP em busca pública.
- Uploads: 10 MB.
- Currículos: 20 por candidato (Pro ilimitado com fair use).
- Vagas: conforme plano.

---

## 20. ADRs

| ID | Decisão | Contexto | Consequências |
|---|---|---|---|
| ARQ-001 | Monólito modular | Time pequeno, custo baixo | Deploy simples; extrair depois |
| ARQ-002 | PostgreSQL + RLS | Multi-tenant seguro | Defesa em profundidade; testar |
| ARQ-003 | Next.js BFF | Segurança de tokens e SEO | Uma camada extra; cache |
| ARQ-004 | Outbox + Hangfire | Sem RabbitMQ no MVP | Simples; menos throughput |
| ARQ-005 | pgvector + FTS | Sem Elasticsearch | Suficiente até 100k vagas |
| ARQ-006 | QuestPDF + OpenXML | Documentos ATS | Controle total; sem LibreOffice |
| ARQ-007 | Provider router de IA | Resiliência e custo | Abstração e avaliação |
| ARQ-008 | Render | Velocidade e custo | Cold start; migrar para VPS se necessário |
| ARQ-009 | Asaas | Mercado brasileiro | PIX/boleto; dependência |
| ARQ-010 | OSM/Nominatim | Gratuito | Limite de uso; cache |
| ARQ-011 | Soft delete + anonimização | LGPD | Complexidade de queries |
| ARQ-012 | Feature flags | Lançamento gradual | Governança |
| ARQ-013 | Scalar | Documentação rica | Menos familiar que Swagger |
| ARQ-014 | UUID v7 | Ordenação temporal | Compatibilidade |
| ARQ-015 | Testes de isolamento no CI | Segurança | Tempo de pipeline |

---

## 21. Implantação

```mermaid
flowchart LR
    GH[GitHub] --> CI[GitHub Actions]
    CI --> T[Testes + build]
    T --> S[Staging]
    S --> SM[Smoke tests]
    SM --> P[Produção]
    P --> M[Migrations]
    M --> H[Health check]
    H -->|falha| R[Rollback]
```

- Blue/green simples no Render (novo deploy + health check).
- Migrations compatíveis para trás.
- Seed idempotente.
- Feature flag para funcionalidade nova.
- Rollback de imagem anterior.

Detalhamento em [DEPLOY.md](DEPLOY.md).

---

## 22. Continuidade

| Cenário | Impacto | Plano |
|---|---|---|
| Banco indisponível | Total | Failover gerenciado; RTO 4h |
| Storage indisponível | Uploads/PDF | Fila e retry; leitura cache |
| IA indisponível | Features de IA | Fallback e mensagem |
| Asaas indisponível | Pagamentos | Fila e reconciliação |
| E-mail indisponível | Notificações | Retry e in-app |
| Deploy com bug | Parcial | Rollback + feature flag |
| Vazamento de credencial | Crítico | Rotação + revogação + auditoria |

- Backup diário + WAL archiving (Scale).
- Teste de restore trimestral.
- Runbooks documentados.
- Postmortem sem culpa.

---

## 23. Referências

- [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md)
- [MODELAGEM_BANCO.md](MODELAGEM_BANCO.md)
- [API_REFERENCE.md](API_REFERENCE.md)
- [SECURITY.md](SECURITY.md)
- [IA_E_MATCHING.md](IA_E_MATCHING.md)
- [DEPLOY.md](DEPLOY.md)
- [TEST_PLAN.md](TEST_PLAN.md)
