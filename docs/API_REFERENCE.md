# API Reference — HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Base:** `https://api.hirebridge.com.br/api/v1`
**Docs interativas:** `https://api.hirebridge.com.br/scalar/v1` · **OpenAPI:** `/openapi/v1.json`
**Contrato inicial:** [openapi.yaml](openapi.yaml) (fluxos críticos para clientes e mocks)

---

## 1. Objetivo

Documentar os contratos HTTP do HireBridge: autenticação, convenções, endpoints por módulo, exemplos, códigos de erro, limites, webhooks e versionamento.

---

## 2. Ambientes

| Ambiente | Base URL |
|---|---|
| Local | `http://localhost:5295/api/v1` |
| Staging | `https://api-staging.hirebridge.com.br/api/v1` |
| Produção | `https://api.hirebridge.com.br/api/v1` |

---

## 3. Autenticação

### 3.1 Modelo

- **Access token:** JWT RS256, 15 minutos.
- **Refresh token:** opaco, 7 dias, rotativo, em cookie `hb_rt` (httpOnly, Secure, SameSite=Lax).
- **Browser:** usa cookies via BFF Next.js; não expõe token em JavaScript.
- **Integrações:** `Authorization: Bearer <access_token>` ou `X-API-Key` (Scale).

### 3.2 Claims

```json
{
  "sub": "0192f2a1-...",
  "email": "renata@consultoria.com.br",
  "role": "recruiter",
  "company_id": "0192f2b2-...",
  "is_superadmin": false,
  "session_id": "0192f2c3-...",
  "iat": 1765000000,
  "exp": 1765000900
}
```

### 3.3 Contexto multiempresa

- `company_id` no token define o tenant.
- Troca via `POST /auth/switch-context`.
- Ausência de `company_id` em rota de empresa → `403 TENANT_CONTEXT_REQUIRED`.
- Divergência entre token e recurso → `403 TENANT_FORBIDDEN`.

### 3.4 API keys (Scale)

```http
GET /api/v1/companies/{companyId}/jobs
X-API-Key: hb_live_xxxxxxxxx
```

- Escopos: `jobs:read`, `jobs:write`, `applications:read`, `applications:write`, `analytics:read`.
- Hash armazenado; chave exibida uma única vez.
- Rate limit próprio por chave.

---

## 4. Convenções

### 4.1 Headers

| Header | Obrigatório | Descrição |
|---|---|---|
| `Authorization` | Sim (exceto público) | `Bearer <token>` |
| `X-Request-Id` | Recomendado | Correlação; gerado se ausente |
| `Accept-Language` | Não | `pt-BR` (padrão), `en-US` |
| `Idempotency-Key` | POST crítico | Deduplicação por 24h |
| `If-None-Match` | Não | Cache ETag |
| `X-API-Key` | Alternativa | Integrações |

### 4.2 Resposta de sucesso

```json
{
  "data": { },
  "meta": { "requestId": "req_...", "traceId": "..." }
}
```

### 4.3 Listas

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 137,
    "totalPages": 7
  }
}
```

Cursor (feed/eventos):

```json
{
  "data": [],
  "meta": { "nextCursor": "eyJpZCI6..." }
}
```

### 4.4 Erros

`Content-Type: application/problem+json`

```json
{
  "type": "https://docs.hirebridge.com.br/errors/validation",
  "title": "Dados inválidos",
  "status": 422,
  "detail": "O campo 'salaryMin' deve ser menor que 'salaryMax'.",
  "instance": "/api/v1/jobs/0192...",
  "code": "VALIDATION_ERROR",
  "errors": {
    "salaryMin": ["Deve ser menor que o salário máximo."]
  },
  "requestId": "req_..."
}
```

### 4.5 Datas e valores

- Datas: ISO 8601 UTC (`2026-12-11T14:00:00Z`).
- Datas civis: `YYYY-MM-DD`.
- Moeda: inteiro em centavos (`salaryMinCents`).
- Percentual: `0–100` com 2 casas.
- IDs: UUID v7.

### 4.6 Paginação e filtros

```http
GET /jobs?page=1&pageSize=20&sort=-publishedAt&status=published&workModel=remote
```

- `page` (1+), `pageSize` (1–100, padrão 20).
- `sort`: campo, prefixo `-` para desc.
- Filtros em `camelCase`.
- Busca textual: `q`.

### 4.7 Idempotência

```http
POST /jobs/{jobId}/applications
Idempotency-Key: 8f14e45f-ea4d-4c1b-9f2e-2d1a7b3c4e5f
```

- Mesma chave + mesmo corpo → retorna a resposta original.
- Mesma chave + corpo diferente → `409 IDEMPOTENCY_CONFLICT`.
- Expira em 24h.

---

## 5. Auth — `/auth`

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/auth/register/candidate` | Público | Cadastro de candidato |
| POST | `/auth/register/company` | Público | Cadastro de empresa + owner + trial |
| POST | `/auth/login` | Público | Login |
| POST | `/auth/mfa/verify` | Público (challenge) | Verifica TOTP |
| POST | `/auth/refresh` | Cookie | Renova access token |
| POST | `/auth/logout` | Autenticado | Revoga sessão atual |
| POST | `/auth/logout-all` | Autenticado | Revoga todas as sessões |
| POST | `/auth/forgot-password` | Público | Envia e-mail |
| POST | `/auth/reset-password` | Público | Redefine com token |
| POST | `/auth/verify-email` | Público | Verifica e-mail |
| POST | `/auth/resend-verification` | Público | Reenvia verificação |
| POST | `/auth/mfa/setup` | Autenticado | Gera segredo + QR |
| POST | `/auth/mfa/enable` | Autenticado | Confirma e ativa |
| POST | `/auth/mfa/disable` | Autenticado | Desativa com senha |
| POST | `/auth/switch-context` | Autenticado | Troca empresa ativa |
| GET | `/auth/sessions` | Autenticado | Lista sessões |
| DELETE | `/auth/sessions/{id}` | Autenticado | Revoga sessão |
| POST | `/auth/accept-invitation` | Público | Aceita convite |

### 5.1 Cadastro de candidato

```http
POST /auth/register/candidate
Content-Type: application/json

{
  "fullName": "Ana Souza",
  "email": "ana@example.com",
  "password": "SenhaForte#2026",
  "phone": "+5511999999999",
  "acceptTerms": true,
  "acceptPrivacy": true,
  "marketingOptIn": false
}
```

`201 Created`

```json
{
  "data": {
    "userId": "0192f2a1-...",
    "email": "ana@example.com",
    "emailVerified": false,
    "accessToken": "...",
    "expiresIn": 900
  }
}
```

### 5.2 Cadastro de empresa

```http
POST /auth/register/company
{
  "ownerName": "Renata Lima",
  "email": "renata@consultoria.com.br",
  "password": "SenhaForte#2026",
  "companyName": "Consultoria Ponte",
  "companySlug": "consultoria-ponte",
  "cnpj": "12.345.678/0001-90",
  "phone": "+5511988887777",
  "acceptTerms": true,
  "acceptPrivacy": true
}
```

`201 Created` → empresa, membership `owner`, assinatura `trialing` (Growth, 14 dias), token.

### 5.3 Login

```http
POST /auth/login
{ "email": "renata@consultoria.com.br", "password": "SenhaForte#2026" }
```

`200 OK`

```json
{
  "data": {
    "accessToken": "...",
    "expiresIn": 900,
    "user": {
      "id": "...",
      "fullName": "Renata Lima",
      "email": "renata@consultoria.com.br",
      "isSuperAdmin": false
    },
    "companies": [
      { "id": "...", "name": "Consultoria Ponte", "role": "owner" },
      { "id": "...", "name": "Acme Ltda", "role": "recruiter" }
    ],
    "requiresCompanySelection": true
  }
}
```

Com MFA: `202 Accepted`

```json
{ "data": { "mfaRequired": true, "challengeId": "..." } }
```

### 5.4 Troca de contexto

```http
POST /auth/switch-context
{ "companyId": "0192f2b2-..." }
```

`200 OK` → novo `accessToken` com `company_id` e `role`.

### 5.5 Sessões

```json
{
  "data": [
    {
      "id": "...",
      "userAgent": "Chrome/131 · Windows",
      "ip": "189.***.***.10",
      "current": true,
      "createdAt": "2026-12-11T10:00:00Z",
      "lastUsedAt": "2026-12-11T14:00:00Z",
      "expiresAt": "2026-12-18T10:00:00Z"
    }
  ]
}
```

---

## 6. Me — `/me`

| Método | Rota | Descrição |
|---|---|---|
| GET | `/me` | Dados do usuário + memberships |
| PATCH | `/me` | Atualiza nome, telefone, avatar, fuso |
| PATCH | `/me/password` | Troca senha (exige atual) |
| GET | `/me/consents` | Lista consentimentos |
| POST | `/me/consents` | Registra/revoga consentimento |
| GET | `/me/notifications` | Lista notificações |
| PATCH | `/me/notifications/{id}/read` | Marca como lida |
| POST | `/me/notifications/read-all` | Marca todas |
| GET | `/me/notification-preferences` | Preferências |
| PUT | `/me/notification-preferences` | Atualiza preferências |
| GET | `/me/export` | Solicita exportação LGPD |
| DELETE | `/me` | Solicita exclusão da conta |

---

## 7. Empresas — `/companies`

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/companies` | Autenticado | Empresas do usuário |
| POST | `/companies` | Autenticado | Cria empresa |
| GET | `/companies/{id}` | Membro | Detalhe |
| PATCH | `/companies/{id}` | Owner/Admin | Atualiza |
| DELETE | `/companies/{id}` | Owner | Soft delete |
| GET | `/companies/{id}/dashboard` | Membro | Métricas |
| GET | `/companies/{id}/addresses` | Membro | Endereços |
| POST | `/companies/{id}/addresses` | Admin | Cria |
| PATCH | `/companies/{id}/addresses/{addressId}` | Admin | Atualiza |
| DELETE | `/companies/{id}/addresses/{addressId}` | Admin | Remove |
| GET | `/companies/{id}/members` | Membro | Equipe |
| PATCH | `/companies/{id}/members/{userId}` | Owner/Admin | Altera papel |
| DELETE | `/companies/{id}/members/{userId}` | Owner/Admin | Remove |
| GET | `/companies/{id}/invitations` | Admin | Convites |
| POST | `/companies/{id}/invitations` | Admin | Convida |
| DELETE | `/companies/{id}/invitations/{invitationId}` | Admin | Revoga |
| POST | `/companies/{id}/logo` | Admin | Upload de logo |
| POST | `/companies/{id}/verify-domain` | Owner | Verifica domínio |

### 7.1 Criar empresa

```http
POST /companies
{
  "legalName": "Acme Tecnologia Ltda",
  "tradeName": "Acme",
  "slug": "acme",
  "cnpj": "12.345.678/0001-90",
  "segment": "Tecnologia",
  "size": "pequena",
  "description": "Software house...",
  "website": "https://acme.com.br",
  "email": "contato@acme.com.br",
  "phone": "+551133334444",
  "address": {
    "zipcode": "01310-100",
    "street": "Av. Paulista",
    "number": "1000",
    "district": "Bela Vista",
    "city": "São Paulo",
    "state": "SP",
    "country": "BR"
  }
}
```

`201 Created` → empresa + membership `owner` + endereço geocodificado.

### 7.2 Dashboard

```http
GET /companies/{id}/dashboard?from=2026-11-11&to=2026-12-11
```

```json
{
  "data": {
    "period": { "from": "2026-11-11", "to": "2026-12-11" },
    "jobs": { "active": 8, "paused": 2, "closed": 14 },
    "applications": { "total": 342, "new": 87, "inReview": 41 },
    "funnel": [
      { "stage": "Recebida", "count": 342, "conversion": 100 },
      { "stage": "Triagem", "count": 210, "conversion": 61.4 },
      { "stage": "Entrevista", "count": 64, "conversion": 30.5 },
      { "stage": "Proposta", "count": 18, "conversion": 28.1 },
      { "stage": "Contratado", "count": 9, "conversion": 50 }
    ],
    "sources": [
      { "source": "landing_page", "count": 190 },
      { "source": "search", "count": 88 },
      { "source": "direct", "count": 64 }
    ],
    "timeToHireDays": 23.4,
    "landingPage": { "views": 4200, "clicks": 610, "conversion": 4.5 },
    "aiCredits": { "used": 128, "limit": 500 }
  }
}
```

---

## 8. Vagas — `/companies/{companyId}/jobs` e `/jobs`

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/companies/{companyId}/jobs` | Membro | Lista com filtros |
| POST | `/companies/{companyId}/jobs` | Admin/Recruiter | Cria |
| GET | `/jobs/{id}` | Membro ou público (published) | Detalhe |
| PATCH | `/jobs/{id}` | Admin/Recruiter | Atualiza |
| DELETE | `/jobs/{id}` | Admin | Arquiva |
| POST | `/jobs/{id}/publish` | Admin/Recruiter | Publica |
| POST | `/jobs/{id}/pause` | Admin/Recruiter | Pausa |
| POST | `/jobs/{id}/resume` | Admin/Recruiter | Reabre |
| POST | `/jobs/{id}/close` | Admin/Recruiter | Encerra |
| POST | `/jobs/{id}/duplicate` | Admin/Recruiter | Duplica |
| GET | `/jobs/{id}/stats` | Membro | Métricas da vaga |
| GET | `/jobs/{id}/applications` | Membro | Candidaturas |
| GET | `/jobs/{id}/skills` | Membro | Skills |
| PUT | `/jobs/{id}/skills` | Admin/Recruiter | Substitui skills |
| GET | `/jobs/{id}/benefits` | Membro | Benefícios |
| PUT | `/jobs/{id}/benefits` | Admin/Recruiter | Substitui |
| GET | `/jobs/{id}/screening-questions` | Membro | Perguntas |
| POST | `/jobs/{id}/screening-questions` | Admin/Recruiter | Cria |
| PATCH | `/jobs/{id}/screening-questions/{qId}` | Admin/Recruiter | Atualiza |
| DELETE | `/jobs/{id}/screening-questions/{qId}` | Admin/Recruiter | Remove |
| GET | `/jobs/{id}/stages` | Membro | Etapas |
| PUT | `/jobs/{id}/stages` | Admin/Recruiter | Reordena/substitui |
| POST | `/jobs/{id}/ai/description` | Admin/Recruiter | Gera descrição |
| POST | `/jobs/{id}/ai/screening-questions` | Admin/Recruiter | Gera perguntas |

### 8.1 Criar vaga

```http
POST /companies/{companyId}/jobs
{
  "title": "Desenvolvedor Backend .NET",
  "area": "Tecnologia",
  "seniority": "pleno",
  "educationLevel": "superior",
  "workModel": "hybrid",
  "workPeriod": "full_time",
  "contractType": "clt",
  "description": "Estamos buscando...",
  "responsibilities": "Desenvolver APIs...",
  "requirements": "3+ anos com .NET...",
  "niceToHave": "Kubernetes...",
  "salaryMinCents": 800000,
  "salaryMaxCents": 1200000,
  "salaryVisible": true,
  "vacanciesCount": 2,
  "isPcd": false,
  "location": {
    "zipcode": "01310-100",
    "street": "Av. Paulista",
    "number": "1000",
    "district": "Bela Vista",
    "city": "São Paulo",
    "state": "SP",
    "country": "BR"
  },
  "contact": {
    "name": "Carlos Pereira",
    "email": "carlos@acme.com.br",
    "phone": "+5511999990000"
  },
  "skills": [
    { "skillId": "...", "isRequired": true, "weight": 3, "minYears": 3 },
    { "skillId": "...", "isRequired": false, "weight": 1 }
  ],
  "stages": [
    { "name": "Triagem", "kind": "screening", "slaDays": 3 },
    { "name": "Entrevista RH", "kind": "interview", "slaDays": 5 },
    { "name": "Entrevista Técnica", "kind": "interview", "slaDays": 5 },
    { "name": "Proposta", "kind": "offer", "slaDays": 3 }
  ]
}
```

`201 Created` → vaga em `draft`.

### 8.2 Publicar

```http
POST /jobs/{id}/publish
```

`200 OK`

```json
{
  "data": {
    "id": "...",
    "status": "published",
    "publishedAt": "2026-12-11T14:00:00Z",
    "publicUrl": "https://hirebridge.com.br/vagas/dev-backend-dotnet-acme"
  }
}
```

Erros:

- `422 JOB_NOT_READY` (campos faltando).
- `402 PLAN_LIMIT_EXCEEDED` (limite de vagas).
- `403 COMPANY_SUSPENDED`.

### 8.3 Lista

```http
GET /companies/{companyId}/jobs?status=published&q=backend&page=1&pageSize=20&sort=-publishedAt
```

### 8.4 Stats

```json
{
  "data": {
    "views": 1240,
    "applications": 87,
    "conversion": 7.0,
    "avgMatchScore": 72.4,
    "byStage": [
      { "stageId": "...", "name": "Triagem", "count": 52 },
      { "stageId": "...", "name": "Entrevista RH", "count": 21 }
    ],
    "sources": [
      { "source": "landing_page", "count": 61 },
      { "source": "search", "count": 26 }
    ]
  }
}
```

---

## 9. Candidaturas — `/applications`

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/jobs/{jobId}/applications` | Candidato | Candidata-se |
| GET | `/applications` | Empresa ou candidato | Lista (escopo pelo papel) |
| GET | `/applications/{id}` | Empresa dona ou candidato | Detalhe |
| PATCH | `/applications/{id}/stage` | Admin/Recruiter | Move etapa |
| POST | `/applications/{id}/reject` | Admin/Recruiter | Reprova |
| POST | `/applications/{id}/withdraw` | Candidato | Desiste |
| POST | `/applications/{id}/hire` | Admin/Recruiter | Marca contratado |
| POST | `/applications/{id}/talent-pool` | Admin/Recruiter | Move para talent pool |
| GET | `/applications/{id}/timeline` | Empresa dona ou candidato | Histórico |
| GET | `/applications/{id}/notes` | Membro | Notas internas |
| POST | `/applications/{id}/notes` | Admin/Recruiter | Cria nota |
| DELETE | `/applications/{id}/notes/{noteId}` | Autor/Admin | Remove nota |
| GET | `/applications/export` | Admin | CSV assíncrono |

### 9.1 Candidatar-se

```http
POST /jobs/{jobId}/applications
Idempotency-Key: ...

{
  "resumeId": "0192...",
  "coverLetter": "Tenho interesse...",
  "answers": [
    { "questionId": "...", "answer": "Sim" },
    { "questionId": "...", "answer": ["Remoto", "Híbrido"] }
  ],
  "consentApplication": true,
  "consentTalentPool": false,
  "source": "landing_page",
  "utm": { "source": "linkedin", "campaign": "backend-jan" }
}
```

`201 Created`

```json
{
  "data": {
    "id": "...",
    "jobId": "...",
    "status": "received",
    "stage": { "id": "...", "name": "Recebida" },
    "matchScore": 78,
    "appliedAt": "2026-12-11T14:00:00Z"
  }
}
```

Erros:

- `409 APPLICATION_DUPLICATE`.
- `422 JOB_NOT_ACCEPTING_APPLICATIONS`.
- `422 PROFILE_INCOMPLETE` (com `missingFields`).
- `402 PLAN_LIMIT_EXCEEDED` (empresa).
- `403 EMAIL_NOT_VERIFIED`.

### 9.2 Detalhe

```json
{
  "data": {
    "id": "...",
    "job": { "id": "...", "title": "Desenvolvedor Backend .NET" },
    "candidate": {
      "id": "...",
      "fullName": "Ana Souza",
      "headline": "Backend .NET | Azure",
      "city": "São Paulo",
      "state": "SP",
      "email": "ana@example.com",
      "phone": "+5511...",
      "profileCompleteness": 86
    },
    "stage": { "id": "...", "name": "Triagem", "slaDays": 3 },
    "status": "screening",
    "matchScore": 78,
    "matchBreakdown": {
      "skills": { "score": 82, "requiredMet": 5, "requiredTotal": 6 },
      "experience": { "score": 75 },
      "education": { "score": 100 },
      "location": { "score": 100 },
      "salary": { "score": 60 },
      "languages": { "score": 80 }
    },
    "resume": { "id": "...", "name": "Backend 2026", "atsScore": 84 },
    "timeline": [ ],
    "appliedAt": "2026-12-11T14:00:00Z",
    "slaDueAt": "2026-12-14T14:00:00Z"
  }
}
```

### 9.3 Mover etapa

```http
PATCH /applications/{id}/stage
{ "stageId": "...", "note": "Boa comunicação." }
```

`200 OK` → aplicação + evento.

Erros: `422 INVALID_STAGE_TRANSITION`, `409 APPLICATION_CLOSED`.

### 9.4 Reprovar

```http
POST /applications/{id}/reject
{ "reason": "Não atende ao requisito de inglês avançado.", "reasonCode": "language" }
```

### 9.5 Timeline

```json
{
  "data": [
    { "type": "application.created", "at": "2026-12-01T10:00:00Z", "actor": "candidate" },
    { "type": "stage.changed", "from": "Recebida", "to": "Triagem", "at": "2026-12-02T09:00:00Z", "actor": "Renata" },
    { "type": "interview.scheduled", "at": "2026-12-05T15:00:00Z", "actor": "Renata" }
  ]
}
```

---

## 10. Entrevistas — `/interviews`

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/companies/{companyId}/interviews` | Membro | Agenda |
| POST | `/applications/{applicationId}/interviews` | Admin/Recruiter | Agenda |
| GET | `/interviews/{id}` | Membro | Detalhe |
| PATCH | `/interviews/{id}` | Admin/Recruiter | Reagenda/atualiza |
| POST | `/interviews/{id}/cancel` | Admin/Recruiter | Cancela |
| POST | `/interviews/{id}/complete` | Entrevistador | Marca realizada |
| GET | `/interviews/{id}/feedback` | Membro | Feedback |
| POST | `/interviews/{id}/feedback` | Entrevistador | Envia scorecard |
| POST | `/interviews/{id}/ai/questions` | Admin/Recruiter | Kit de perguntas |

### 10.1 Agendar

```http
POST /applications/{applicationId}/interviews
{
  "title": "Entrevista técnica",
  "kind": "technical",
  "scheduledAt": "2026-12-15T14:00:00Z",
  "durationMin": 60,
  "modality": "remote",
  "meetingUrl": "https://meet.google.com/...",
  "interviewerIds": ["...", "..."]
}
```

`201 Created` → entrevista + convites + `.ics`.

### 10.2 Feedback

```http
POST /interviews/{id}/feedback
{
  "scorecard": {
    "technical": { "score": 4, "weight": 2, "comment": "Bom domínio de EF Core." },
    "communication": { "score": 5, "weight": 1, "comment": "Clara e objetiva." },
    "problemSolving": { "score": 3, "weight": 2, "comment": "Ok, precisa aprofundar." }
  },
  "recommendation": "advance",
  "notes": "Recomendo próxima etapa."
}
```

---

## 11. Propostas — `/offers`

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/applications/{applicationId}/offers` | Admin | Cria rascunho |
| GET | `/offers/{id}` | Empresa ou candidato | Detalhe |
| PATCH | `/offers/{id}` | Admin | Atualiza rascunho |
| POST | `/offers/{id}/send` | Admin | Envia |
| POST | `/offers/{id}/accept` | Candidato | Aceita |
| POST | `/offers/{id}/decline` | Candidato | Recusa |
| POST | `/offers/{id}/cancel` | Admin | Cancela |
| GET | `/candidates/me/offers` | Candidato | Minhas propostas |

### 11.1 Enviar

```http
POST /offers/{id}/send
```

```json
{
  "data": {
    "id": "...",
    "status": "sent",
    "sentAt": "2026-12-11T14:00:00Z",
    "expiresAt": "2026-12-18T14:00:00Z",
    "acceptUrl": "https://hirebridge.com.br/app/propostas/..."
  }
}
```

### 11.2 Aceite

```http
POST /offers/{id}/accept
{ "confirm": true }
```

`200 OK` → proposta `accepted`, candidatura `hired`, vaga atualizada.

Erros: `409 OFFER_EXPIRED`, `409 OFFER_ALREADY_RESPONDED`.

---

## 12. Candidatos — `/candidates`

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/candidates/me/profile` | Candidato | Perfil completo |
| PUT | `/candidates/me/profile` | Candidato | Atualiza perfil |
| GET | `/candidates/me/dashboard` | Candidato | Dashboard |
| GET | `/candidates/me/experiences` | Candidato | Experiências |
| POST | `/candidates/me/experiences` | Candidato | Cria |
| PATCH | `/candidates/me/experiences/{id}` | Candidato | Atualiza |
| DELETE | `/candidates/me/experiences/{id}` | Candidato | Remove |
| GET | `/candidates/me/education` | Candidato | Formação |
| POST | `/candidates/me/education` | Candidato | Cria |
| PATCH | `/candidates/me/education/{id}` | Candidato | Atualiza |
| DELETE | `/candidates/me/education/{id}` | Candidato | Remove |
| GET | `/candidates/me/skills` | Candidato | Skills |
| PUT | `/candidates/me/skills` | Candidato | Substitui |
| GET | `/candidates/me/languages` | Candidato | Idiomas |
| PUT | `/candidates/me/languages` | Candidato | Substitui |
| GET | `/candidates/me/certifications` | Candidato | Certificações |
| POST | `/candidates/me/certifications` | Candidato | Cria |
| DELETE | `/candidates/me/certifications/{id}` | Candidato | Remove |
| GET | `/candidates/me/projects` | Candidato | Projetos |
| POST | `/candidates/me/projects` | Candidato | Cria |
| GET | `/candidates/me/preferences` | Candidato | Preferências |
| PUT | `/candidates/me/preferences` | Candidato | Atualiza |
| POST | `/candidates/me/resume-import` | Candidato | Importa currículo |
| GET | `/candidates/me/applications` | Candidato | Candidaturas |
| GET | `/candidates/me/interviews` | Candidato | Entrevistas |
| GET | `/candidates/me/recommendations` | Candidato | Vagas recomendadas |
| GET | `/candidates/me/matches` | Candidato | Matches |
| GET | `/candidates/me/profile-views` | Candidato | Visualizações |
| POST | `/candidates/me/avatar` | Candidato | Upload |
| GET | `/candidates/me/export` | Candidato | Exportação LGPD |
| DELETE | `/candidates/me` | Candidato | Exclusão |

### 12.1 Perfil

```json
{
  "data": {
    "userId": "...",
    "fullName": "Ana Souza",
    "email": "ana@example.com",
    "phone": "+5511999999999",
    "headline": "Backend .NET | Azure | APIs",
    "summary": "5 anos construindo APIs...",
    "city": "São Paulo",
    "state": "SP",
    "country": "BR",
    "linkedinUrl": "https://linkedin.com/in/ana",
    "githubUrl": "https://github.com/ana",
    "visibility": "applied_only",
    "completeness": 86,
    "atsScore": 84,
    "experiences": [ ],
    "education": [ ],
    "skills": [ ],
    "languages": [ ],
    "certifications": [ ],
    "projects": [ ],
    "preferences": { }
  }
}
```

### 12.2 Dashboard

```json
{
  "data": {
    "profile": { "completeness": 86, "atsScore": 84 },
    "applications": {
      "total": 12,
      "byStatus": { "received": 3, "screening": 4, "interview": 2, "offer": 1, "rejected": 2 }
    },
    "interviews": [ { "id": "...", "title": "Entrevista técnica", "scheduledAt": "..." } ],
    "matches": [ { "jobId": "...", "title": "...", "score": 91 } ],
    "profileViews": 7,
    "recommendedJobs": [ ]
  }
}
```

### 12.3 Importar currículo

```http
POST /candidates/me/resume-import
{ "fileId": "..." }
```

`202 Accepted`

```json
{ "data": { "importId": "...", "status": "processing" } }
```

Depois: `GET /candidates/me/resume-import/{importId}` → dados extraídos para revisão.

---

## 13. Currículos — `/resumes`

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/resumes/templates` | Público | Templates |
| GET | `/candidates/me/resumes` | Candidato | Lista |
| POST | `/candidates/me/resumes` | Candidato | Cria |
| GET | `/resumes/{id}` | Dono | Detalhe |
| PUT | `/resumes/{id}` | Dono | Atualiza conteúdo |
| DELETE | `/resumes/{id}` | Dono | Remove |
| POST | `/resumes/{id}/generate` | Dono | Gera PDF/DOCX |
| GET | `/resumes/{id}/download?format=pdf` | Dono | URL assinada |
| POST | `/resumes/{id}/ats-analysis` | Dono | Analisa |
| POST | `/resumes/{id}/tailor` | Dono | Adapta para vaga |
| POST | `/resumes/{id}/duplicate` | Dono | Duplica |
| POST | `/candidates/me/resumes/{id}/publish` | Dono | Link público |

### 13.1 Gerar

```http
POST /resumes/{id}/generate
{ "formats": ["pdf", "docx"] }
```

`202 Accepted`

```json
{ "data": { "jobId": "...", "status": "processing" } }
```

`GET /resumes/{id}` retorna `status: ready` e URLs.

### 13.2 ATS Analysis

```http
POST /resumes/{id}/ats-analysis
{ "jobId": "..." }
```

```json
{
  "data": {
    "score": 74,
    "band": "bom",
    "dimensions": {
      "parseability": { "score": 92, "weight": 25 },
      "keywords": { "score": 58, "weight": 25 },
      "experience": { "score": 76, "weight": 20 },
      "formatting": { "score": 88, "weight": 15 },
      "completeness": { "score": 80, "weight": 15 }
    },
    "issues": [
      { "code": "MISSING_KEYWORD", "severity": "high", "message": "A vaga pede Kubernetes; não encontrado.", "suggestion": "Inclua se você tiver experiência." }
    ],
    "matchedKeywords": ["C#", ".NET", "SQL", "Azure"],
    "missingKeywords": ["Kubernetes", "Docker"],
    "readability": { "pages": 2, "words": 480, "columns": 1 }
  }
}
```

### 13.3 Tailor

```http
POST /resumes/{id}/tailor
{ "jobId": "...", "acceptSuggestions": true }
```

- Nunca adiciona experiência inexistente.
- Retorna diff revisável.

---

## 14. Skills — `/skills`

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/skills?q=java` | Autenticado | Busca/autocomplete |
| GET | `/skills/trending` | Público | Skills em alta |
| POST | `/skills` | Admin | Cria |
| PATCH | `/skills/{id}` | Admin | Atualiza |

---

## 15. Busca — `/search`

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/search/jobs` | Público | Busca de vagas |
| GET | `/search/companies` | Público | Busca de empresas |
| GET | `/search/candidates` | Empresa | Busca de talentos |
| GET | `/search/suggestions?q=` | Público | Autocomplete |

### 15.1 Busca de vagas

```http
GET /search/jobs?q=backend%20.net&city=São%20Paulo&workModel=hybrid&contractType=clt&salaryMin=8000&page=1&pageSize=20
```

```json
{
  "data": [
    {
      "id": "...",
      "title": "Desenvolvedor Backend .NET",
      "company": { "id": "...", "name": "Acme", "logoUrl": "...", "verified": false },
      "location": { "city": "São Paulo", "state": "SP", "workModel": "hybrid" },
      "salary": { "minCents": 800000, "maxCents": 1200000, "visible": true },
      "publishedAt": "2026-12-10T12:00:00Z",
      "matchScore": 88
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 43 }
}
```

### 15.2 Busca de talentos

```http
GET /search/candidates?skills=C%23,.NET&city=São%20Paulo&minYears=3&availability=immediate
```

- Requer plano Growth+.
- Retorna perfis com visibilidade compatível.
- Contato mascarado até convite aceito.
- Limite de 100 resultados por consulta.

---

## 16. Matching — `/matching`

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/jobs/{id}/matches` | Empresa | Candidatos rankeados |
| GET | `/candidates/me/matches` | Candidato | Vagas rankeadas |
| GET | `/matching/{applicationId}/explain` | Empresa | Explicação |
| POST | `/jobs/{id}/matches/recalculate` | Admin | Recalcula |
| POST | `/matching/feedback` | Autenticado | Feedback de utilidade |

### 16.1 Match de vaga

```json
{
  "data": [
    {
      "candidateId": "...",
      "fullName": "Ana Souza",
      "headline": "Backend .NET",
      "score": 88,
      "hardFiltersPassed": true,
      "breakdown": {
        "skills": { "score": 92, "met": 6, "total": 6 },
        "experience": { "score": 85 },
        "education": { "score": 100 },
        "location": { "score": 100 },
        "salary": { "score": 70 },
        "languages": { "score": 80 }
      },
      "highlights": ["6/6 skills obrigatórias", "Localização compatível"],
      "gaps": ["Inglês avançado"]
    }
  ]
}
```

---

## 17. Landing Pages e Público

### 17.1 Empresa

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/companies/{id}/page` | Admin | Página |
| PUT | `/companies/{id}/page` | Admin | Atualiza |
| POST | `/companies/{id}/page/publish` | Admin | Publica |
| POST | `/companies/{id}/page/unpublish` | Admin | Despublica |
| GET | `/companies/{id}/page/versions` | Admin | Versões |
| POST | `/companies/{id}/page/domain` | Owner (Scale) | Domínio próprio |
| DELETE | `/companies/{id}/page/domain` | Owner | Remove domínio |

### 17.2 Candidato

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/candidates/me/page` | Candidato | Página |
| PUT | `/candidates/me/page` | Candidato | Atualiza |
| POST | `/candidates/me/page/publish` | Candidato | Publica |
| POST | `/candidates/me/page/unpublish` | Candidato | Despublica |

### 17.3 Público (sem auth)

| Método | Rota | Descrição |
|---|---|---|
| GET | `/public/companies/{slug}` | Landing page |
| GET | `/public/companies/{slug}/jobs` | Vagas publicadas |
| GET | `/public/jobs/{slug}` | Detalhe da vaga |
| GET | `/public/jobs/{slug}/similar` | Vagas similares |
| GET | `/public/candidates/{slug}` | Perfil público |
| POST | `/public/companies/{slug}/talent-pool` | Entrar no banco de talentos |
| GET | `/public/locations/autocomplete?q=` | Autocomplete |
| GET | `/public/cep/{cep}` | Consulta CEP |
| GET | `/public/geo/reverse?lat=&lng=` | Reverse geocoding |

### 17.4 Landing pública

```json
{
  "data": {
    "company": {
      "id": "...",
      "name": "Acme",
      "slug": "acme",
      "logoUrl": "...",
      "about": "...",
      "benefits": [ "Plano de saúde", "VR" ],
      "location": { "city": "São Paulo", "state": "SP", "latitude": -23.56, "longitude": -46.65 }
    },
    "page": {
      "headline": "Construa o futuro com a gente",
      "sections": [ ],
      "seo": { "title": "...", "description": "..." }
    },
    "jobs": [
      {
        "id": "...",
        "title": "Desenvolvedor Backend .NET",
        "slug": "dev-backend-dotnet",
        "workModel": "hybrid",
        "contractType": "clt",
        "location": { "city": "São Paulo", "state": "SP" },
        "salary": { "visible": true, "minCents": 800000, "maxCents": 1200000 },
        "publishedAt": "..."
      }
    ]
  }
}
```

---

## 18. IA — `/ai`

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| POST | `/ai/job-description` | Admin/Recruiter | Gera descrição |
| POST | `/ai/screening-questions` | Admin/Recruiter | Gera perguntas |
| POST | `/ai/resume-analysis` | Candidato | Analisa currículo |
| POST | `/ai/resume-tailor` | Candidato | Adapta currículo |
| POST | `/ai/cover-letter` | Candidato | Carta |
| POST | `/ai/match-explanation` | Empresa/candidato | Explica match |
| POST | `/ai/candidate-summary` | Empresa | Resume candidato |
| POST | `/ai/interview-kit` | Empresa | Kit de entrevista |
| POST | `/ai/career-chat` | Candidato | Chat de carreira |
| POST | `/ai/bias-check` | Empresa | Analisa linguagem |
| GET | `/ai/usage` | Autenticado | Consumo |
| GET | `/ai/artifacts/{id}` | Dono | Artefato |
| POST | `/ai/artifacts/{id}/feedback` | Dono | Feedback |

### 18.1 Geração de descrição

```http
POST /ai/job-description
{
  "title": "Desenvolvedor Backend .NET",
  "area": "Tecnologia",
  "seniority": "pleno",
  "workModel": "hybrid",
  "skills": ["C#", ".NET", "SQL Server", "Azure"],
  "tone": "inclusive",
  "language": "pt-BR"
}
```

`200 OK`

```json
{
  "data": {
    "artifactId": "...",
    "status": "draft",
    "content": {
      "summary": "...",
      "responsibilities": ["..."],
      "requirements": ["..."],
      "niceToHave": ["..."],
      "benefits": ["..."]
    },
    "usage": { "credits": 1, "remaining": 372 }
  }
}
```

### 18.2 Chat de carreira

```http
POST /ai/career-chat
{
  "message": "Como melhorar meu currículo para vagas de backend sênior?",
  "context": { "candidateId": "..." }
}
```

`200 OK` → resposta + sugestões + `artifactId`.

Erros:

- `402 AI_QUOTA_EXCEEDED`.
- `503 AI_PROVIDER_UNAVAILABLE`.
- `422 AI_BLOCKED` (conteúdo proibido).

---

## 19. Analytics — `/analytics`

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/companies/{id}/analytics/overview` | Membro | Visão geral |
| GET | `/companies/{id}/analytics/funnel` | Membro | Funil |
| GET | `/companies/{id}/analytics/sources` | Membro | Fontes |
| GET | `/companies/{id}/analytics/time-to-hire` | Membro | Tempo |
| GET | `/companies/{id}/analytics/jobs` | Membro | Por vaga |
| GET | `/companies/{id}/analytics/diversity` | Admin | Diversidade agregada |
| POST | `/companies/{id}/analytics/export` | Admin | Exporta |
| GET | `/analytics/export/{jobId}` | Admin | Status |

Parâmetros: `from`, `to`, `jobId`, `groupBy`.

---

## 20. Billing — `/billing`

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/plans` | Público | Planos ativos |
| GET | `/companies/{id}/subscription` | Membro | Assinatura |
| POST | `/companies/{id}/subscription/checkout` | Owner | Checkout |
| POST | `/companies/{id}/subscription/cancel` | Owner | Cancela |
| POST | `/companies/{id}/subscription/reactivate` | Owner | Reativa |
| GET | `/companies/{id}/invoices` | Owner | Faturas |
| GET | `/invoices/{id}` | Owner | Detalhe |
| GET | `/companies/{id}/credits` | Membro | Extrato |
| POST | `/companies/{id}/credits/purchase` | Owner | Compra créditos |
| GET | `/candidates/me/subscription` | Candidato | Assinatura |
| POST | `/candidates/me/subscription/checkout` | Candidato | Checkout |
| POST | `/candidates/me/subscription/cancel` | Candidato | Cancela |
| GET | `/candidates/me/invoices` | Candidato | Faturas |
| POST | `/billing/webhooks/asaas` | Público assinado | Webhook |

### 20.1 Checkout

```http
POST /companies/{id}/subscription/checkout
{
  "planCode": "growth",
  "billingCycle": "monthly",
  "paymentMethod": "credit_card",
  "couponCode": null
}
```

```json
{
  "data": {
    "subscriptionId": "...",
    "status": "trialing",
    "checkoutUrl": "https://asaas.com/checkout/...",
    "trialEndsAt": "2026-12-25T14:00:00Z"
  }
}
```

### 20.2 Webhook Asaas

```http
POST /billing/webhooks/asaas
asaas-access-token: <secret>
```

```json
{
  "id": "evt_...",
  "event": "PAYMENT_CONFIRMED",
  "payment": {
    "id": "pay_...",
    "subscription": "sub_...",
    "value": 299.00,
    "status": "CONFIRMED"
  }
}
```

- Validar token/assinatura.
- Idempotência por `event.id`.
- Processar assíncrono.
- Responder `200` rápido.

---

## 21. Admin — `/admin`

| Método | Rota | Descrição |
|---|---|---|
| GET | `/admin/cockpit` | Métricas gerais |
| GET | `/admin/metrics` | Série temporal |
| GET | `/admin/companies` | Empresas |
| GET | `/admin/companies/{id}` | Detalhe |
| PATCH | `/admin/companies/{id}/status` | Suspende/reativa |
| GET | `/admin/users` | Usuários |
| GET | `/admin/users/{id}` | Detalhe |
| PATCH | `/admin/users/{id}/status` | Suspende/reativa |
| POST | `/admin/users/{id}/reset-password` | Força reset |
| POST | `/admin/users/{id}/impersonate` | Sessão read-only |
| GET | `/admin/jobs` | Vagas |
| PATCH | `/admin/jobs/{id}/moderation` | Modera |
| GET | `/admin/applications` | Candidaturas |
| GET | `/admin/plans` | Planos |
| POST | `/admin/plans` | Cria |
| PATCH | `/admin/plans/{id}` | Atualiza |
| GET | `/admin/subscriptions` | Assinaturas |
| GET | `/admin/invoices` | Faturas |
| GET | `/admin/ai/usage` | Uso de IA |
| GET | `/admin/moderation` | Fila |
| PATCH | `/admin/moderation/{id}` | Resolve |
| GET | `/admin/lgpd/requests` | Solicitações |
| PATCH | `/admin/lgpd/requests/{id}` | Atualiza |
| GET | `/admin/audit` | Auditoria |
| GET | `/admin/settings` | Configurações |
| PATCH | `/admin/settings/{key}` | Atualiza |
| GET | `/admin/feature-flags` | Flags |
| PATCH | `/admin/feature-flags/{key}` | Atualiza |
| GET | `/admin/health` | Saúde |
| POST | `/admin/communications` | Comunicado |

### 21.1 Cockpit

```json
{
  "data": {
    "mrrCents": 12500000,
    "arrCents": 150000000,
    "activeCompanies": 142,
    "trialCompanies": 31,
    "activeCandidates": 18420,
    "publishedJobs": 2710,
    "applications30d": 15840,
    "hires30d": 214,
    "churnRate": 2.1,
    "ai": { "runs30d": 48210, "costUsd": 612.40, "failures": 41 },
    "moderation": { "open": 7, "resolved30d": 23 },
    "lgpd": { "pending": 2, "overdue": 0 }
  }
}
```

### 21.2 Impersonation

```http
POST /admin/users/{id}/impersonate
{ "reason": "Suporte ao chamado #4821", "readOnly": true }
```

`200 OK` → token com `act` (actor), `read_only: true`, 30 min. Toda ação é auditada.

---

## 22. Notificações — `/notifications`

| Método | Rota | Descrição |
|---|---|---|
| GET | `/notifications` | Lista paginada |
| GET | `/notifications/unread-count` | Contador |
| PATCH | `/notifications/{id}/read` | Marca lida |
| POST | `/notifications/read-all` | Marca todas |
| GET | `/notifications/preferences` | Preferências |
| PUT | `/notifications/preferences` | Atualiza |

---

## 23. Uploads — `/uploads`

| Método | Rota | Descrição |
|---|---|---|
| POST | `/uploads/intent` | URL pré-assinada |
| POST | `/uploads/{fileId}/complete` | Confirma upload |
| GET | `/files/{id}/signed-url` | URL temporária |
| DELETE | `/files/{id}` | Remove |

### 23.1 Intent

```http
POST /uploads/intent
{
  "kind": "resume",
  "fileName": "curriculo-ana.pdf",
  "mimeType": "application/pdf",
  "sizeBytes": 245760
}
```

```json
{
  "data": {
    "fileId": "...",
    "uploadUrl": "https://r2.../...",
    "expiresAt": "2026-12-11T14:15:00Z"
  }
}
```

---

## 24. Webhooks e API Keys

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| GET | `/companies/{id}/webhooks` | Owner/Admin | Lista |
| POST | `/companies/{id}/webhooks` | Owner/Admin | Cria |
| PATCH | `/webhooks/{id}` | Owner/Admin | Atualiza |
| DELETE | `/webhooks/{id}` | Owner/Admin | Remove |
| POST | `/webhooks/{id}/test` | Owner/Admin | Testa |
| GET | `/webhooks/{id}/deliveries` | Owner/Admin | Entregas |
| GET | `/companies/{id}/api-keys` | Owner | Lista |
| POST | `/companies/{id}/api-keys` | Owner | Cria |
| DELETE | `/api-keys/{id}` | Owner | Revoga |

### 24.1 Eventos

| Evento | Payload principal |
|---|---|
| `job.published` | `jobId`, `companyId`, `title`, `publicUrl` |
| `job.closed` | `jobId`, `reason` |
| `application.created` | `applicationId`, `jobId`, `candidateId` |
| `application.stage_changed` | `applicationId`, `from`, `to` |
| `application.rejected` | `applicationId`, `reasonCode` |
| `interview.scheduled` | `interviewId`, `scheduledAt` |
| `offer.sent` | `offerId`, `expiresAt` |
| `offer.accepted` | `offerId`, `applicationId` |
| `subscription.updated` | `subscriptionId`, `status` |
| `payment.confirmed` | `invoiceId`, `amountCents` |

### 24.2 Assinatura

```http
X-HireBridge-Signature: t=1765000000,v1=hex(hmac_sha256(secret, t + "." + body))
X-HireBridge-Event: application.created
X-HireBridge-Delivery: uuid
```

- Tolerância de 5 min.
- Retry: 1 min, 5 min, 30 min, 2h, 6h, 24h.
- Dead-letter após 8 tentativas.
- Idempotência por `X-HireBridge-Delivery`.

---

## 25. Health e OpenAPI

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health/live` | Processo vivo |
| GET | `/health/ready` | DB, storage, fila |
| GET | `/openapi/v1.json` | OpenAPI 3.0 |
| GET | `/scalar/v1` | UI Scalar |

```json
{ "status": "Healthy", "checks": { "db": "Healthy", "storage": "Healthy", "jobs": "Healthy" } }
```

---

## 26. Catálogo de erros

| Código | HTTP | Descrição |
|---|---|---|
| `VALIDATION_ERROR` | 422 | Campos inválidos |
| `AUTH_INVALID_CREDENTIALS` | 401 | E-mail/senha inválidos |
| `AUTH_EMAIL_NOT_VERIFIED` | 403 | E-mail não verificado |
| `AUTH_MFA_REQUIRED` | 202 | MFA necessário |
| `AUTH_MFA_INVALID` | 401 | Código inválido |
| `AUTH_TOKEN_EXPIRED` | 401 | Token expirado |
| `AUTH_SESSION_REVOKED` | 401 | Sessão revogada |
| `FORBIDDEN` | 403 | Sem permissão |
| `TENANT_CONTEXT_REQUIRED` | 403 | Contexto de empresa ausente |
| `TENANT_FORBIDDEN` | 403 | Empresa divergente |
| `NOT_FOUND` | 404 | Recurso inexistente |
| `COMPANY_SUSPENDED` | 403 | Empresa suspensa |
| `COMPANY_SLUG_TAKEN` | 409 | Slug em uso |
| `CNPJ_ALREADY_EXISTS` | 409 | CNPJ duplicado |
| `JOB_NOT_READY` | 422 | Vaga incompleta |
| `JOB_INVALID_TRANSITION` | 422 | Transição inválida |
| `JOB_NOT_ACCEPTING_APPLICATIONS` | 422 | Vaga fechada/pausada |
| `APPLICATION_DUPLICATE` | 409 | Já candidatado |
| `APPLICATION_INVALID_TRANSITION` | 422 | Etapa inválida |
| `APPLICATION_CLOSED` | 409 | Processo encerrado |
| `PROFILE_INCOMPLETE` | 422 | Perfil mínimo incompleto |
| `RESUME_NOT_READY` | 409 | Currículo em processamento |
| `OFFER_EXPIRED` | 409 | Proposta expirada |
| `OFFER_ALREADY_RESPONDED` | 409 | Proposta já respondida |
| `PLAN_LIMIT_EXCEEDED` | 402 | Limite do plano |
| `AI_QUOTA_EXCEEDED` | 402 | Créditos esgotados |
| `AI_PROVIDER_UNAVAILABLE` | 503 | IA indisponível |
| `AI_BLOCKED` | 422 | Conteúdo bloqueado |
| `UPLOAD_INVALID_TYPE` | 422 | Tipo não permitido |
| `UPLOAD_TOO_LARGE` | 413 | Arquivo grande |
| `UPLOAD_INFECTED` | 422 | Arquivo malicioso |
| `RATE_LIMITED` | 429 | Muitas requisições |
| `IDEMPOTENCY_CONFLICT` | 409 | Corpo diferente para a mesma chave |
| `LGPD_REQUEST_PENDING` | 409 | Solicitação em andamento |
| `INTERNAL_ERROR` | 500 | Erro inesperado |

### 26.1 Formato

Sempre `application/problem+json` com `code` estável. Nunca expor stack trace, SQL ou detalhes internos.

---

## 27. Rate limits

| Escopo | Limite |
|---|---|
| Login | 5/15 min por e-mail+IP |
| Cadastro | 3/h por IP |
| Recuperação de senha | 3/h por e-mail |
| API autenticada | 120/min por usuário |
| API por empresa | 1.000/min |
| Busca pública | 60/min por IP |
| IA | 20/min por usuário |
| Upload | 20/h por usuário |
| Webhook de saída | 100/min por empresa |

Headers:

```http
X-RateLimit-Limit: 120
X-RateLimit-Remaining: 87
X-RateLimit-Reset: 1765000060
Retry-After: 30
```

---

## 28. Versionamento e depreciação

- Versão no path (`/v1`).
- Mudanças compatíveis: novos campos opcionais.
- Mudanças incompatíveis: `/v2`.
- Depreciação: header `Deprecation` + `Sunset`, aviso de 6 meses.
- OpenAPI versionado no repositório.

---

## 29. Exemplos de fluxo completo

### 29.1 Candidato vindo da landing

```http
GET /public/companies/acme
GET /public/jobs/dev-backend-dotnet
POST /auth/register/candidate
POST /auth/verify-email
GET /candidates/me/profile
PUT /candidates/me/profile
POST /candidates/me/resumes
POST /resumes/{id}/ats-analysis
POST /jobs/{jobId}/applications
GET /candidates/me/applications
```

### 29.2 Empresa publicando vaga

```http
POST /auth/login
POST /auth/switch-context
POST /companies/{id}/jobs
PUT /jobs/{id}/skills
PUT /jobs/{id}/stages
POST /jobs/{id}/publish
GET /companies/{id}/dashboard
```

### 29.3 Recrutador conduzindo processo

```http
GET /jobs/{id}/applications?status=received
PATCH /applications/{id}/stage
POST /applications/{id}/interviews
POST /interviews/{id}/feedback
POST /applications/{id}/offers
POST /offers/{id}/send
```

### 29.4 SuperAdmin

```http
POST /auth/login
POST /auth/mfa/verify
GET /admin/cockpit
GET /admin/moderation
PATCH /admin/moderation/{id}
GET /admin/lgpd/requests
GET /admin/audit
```

---

## 30. Documentos relacionados

- [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md)
- [ARQUITETURA_HireBridge.md](ARQUITETURA_HireBridge.md)
- [MODELAGEM_BANCO.md](MODELAGEM_BANCO.md)
- [SECURITY.md](SECURITY.md)
- [IA_E_MATCHING.md](IA_E_MATCHING.md)
- [TEST_PLAN.md](TEST_PLAN.md)
- [CONFORMIDADE_HIREBRIDGE.md](CONFORMIDADE_HIREBRIDGE.md)

---

## 31. Endpoints adicionais implementados (conformidade — 2026-12-29)

> Todos os endpoints abaixo têm prefixo `/api/v1` e envelope `{ data = ... }` (204 quando indicado). Requerem autenticação salvo indicação em contrário. Implementados em `MeEndpoints.cs`, `CandidateExtrasEndpoints.cs`, `CompanyExtrasEndpoints.cs`, `BillingExtrasEndpoints.cs`, `ResumeExtrasEndpoints.cs` e `AdminExtrasEndpoints.cs`.

### 31.1 Conta, sessões e segurança

| Método | Rota | Descrição |
|---|---|---|
| GET | `/me` | Dados da conta (`id, fullName, email, phoneE164, timezone, locale, avatarUrl, isSuperAdmin, emailVerified, mfaEnabled`) |
| PATCH | `/me` | Atualiza `fullName`, `phoneE164`, `timezone` (204) |
| PATCH | `/me/password` | Troca de senha com validação da senha atual; revoga as outras sessões (204) |
| GET | `/auth/sessions` | Sessões ativas do usuário (`id, userAgent, ip, current, createdAt, lastUsedAt, expiresAt`) |
| DELETE | `/auth/sessions/{id}` | Revoga uma sessão do próprio usuário (204) |
| POST | `/auth/logout-all` | Revoga todas as sessões ativas do usuário (204) |
| POST | `/auth/resend-verification` | Reenvia e-mail de verificação (anônimo; responde 204 sempre) |
| POST | `/auth/mfa/disable` | Desativa MFA confirmando a senha (204) |
| GET | `/me/notification-preferences` | `{ applicationUpdates, recommendedJobs, interviewReminders, digestFrequency }` |
| PUT | `/me/notification-preferences` | Atualiza as preferências acima (204) |
| GET | `/notifications/preferences` | Lista `[{ type, inApp, email, digest }]` do usuário |

`POST /auth/mfa/setup` passa a derivar o usuário do token (sem corpo na requisição). `POST /auth/login` e `POST /auth/mfa/verify` passaram a retornar `refreshToken` no corpo (usado pelo BFF para gravar cookie httpOnly e renovar via `POST /auth/refresh`).

### 31.2 Candidato

| Método | Rota | Descrição |
|---|---|---|
| GET | `/candidates/me/saved-jobs` | Vagas salvas (`id, jobId, jobSlug, title, companyName, companySlug, city, state, workModel, contractType, salaryMinCents, salaryMaxCents, salaryVisible, matchScore, expiresAt, savedAt`) |
| POST | `/candidates/me/saved-jobs/{jobId}` | Salva vaga publicada (201/200) |
| DELETE | `/candidates/me/saved-jobs/{jobId}` | Remove vaga salva (204) |
| GET | `/candidates/me/matches` | Matches explicáveis (`jobId, jobSlug, jobTitle, companyName, companySlug, city, state, workModel, contractType, salaryMinCents, salaryMaxCents, salaryVisible, score, hardFiltersPassed, breakdown{skills{score,met,total},experience,education,location,salary,languages}, highlights, gaps, suggestion`) |
| GET | `/candidates/me/recommendations` | Recomendações (`id, jobSlug, title, companyName, companySlug, ..., matchScore, reasons[], attention[]`) |
| GET | `/candidates/me/job-alerts` | Alertas de vaga (`id, name, filters, frequency, isActive, lastSentAt, createdAt`) |
| POST | `/candidates/me/job-alerts` | Cria alerta `{ name, filters, frequency }` → `{ id }` (201) |
| PATCH | `/candidates/me/job-alerts/{id}` | Atualiza `isActive`, `name`, `frequency`, `filters` (204) |
| DELETE | `/candidates/me/job-alerts/{id}` | Exclui alerta (204) |
| GET | `/candidates/me/page` | Configuração do perfil público (`slug, headline, about, isPublished, showSummary, showExperience, showSkills, showContact, viewsCount`) |
| PUT | `/candidates/me/page` | Atualiza perfil público (slug único; `409 SLUG_TAKEN` / `422 VALIDATION_ERROR`) (204) |
| POST | `/candidates/me/page/publish` | Publica perfil público (204) |
| POST | `/candidates/me/page/unpublish` | Despublica perfil público (204) |
| GET | `/public/candidates/{slug}` | **Anônimo.** Perfil público publicado; incrementa `viewsCount`; 404 se não publicado |
| GET | `/candidates/me/dashboard` | Retorna views reais e até 4 recomendações além dos campos já documentados |

### 31.3 Empresa, equipe e integrações

| Método | Rota | Descrição |
|---|---|---|
| GET | `/companies/{companyId}/members` | Membros ativos com papel, `joinedAt`, `lastActiveAt`, `isCurrentUser` |
| PATCH | `/companies/{companyId}/members/{userId}` | Altera papel (owner/admin; protege último owner) (204) |
| DELETE | `/companies/{companyId}/members/{userId}` | Remove membro (owner/admin; protege último owner) (204) |
| GET | `/companies/{companyId}/invitations` | Convites com status (`pending/accepted/revoked/expired`) |
| POST | `/companies/{companyId}/invitations` | Cria convite `{ email, role }` e retorna o DTO completo do convite (201) |
| DELETE | `/companies/{companyId}/invitations/{invitationId}` | Revoga convite (204) |
| POST | `/companies/{companyId}/invitations/{invitationId}/resend` | Renova expiração do convite por 7 dias (204) |
| GET | `/companies/{companyId}/addresses` | Lista endereços |
| DELETE | `/companies/{companyId}/addresses/{addressId}` | Remove endereço (204) |
| GET | `/companies/{companyId}/notification-preferences` | Preferências de notificação da empresa (JSON) |
| PUT | `/companies/{companyId}/notification-preferences` | Persiste preferências da empresa (204) |
| GET | `/companies/{companyId}/lgpd-policy` | Política LGPD da empresa (JSON) |
| PATCH | `/companies/{companyId}/lgpd-policy` | Persiste política LGPD da empresa (204) |
| POST | `/companies/{companyId}/page/domain` | Define domínio próprio da landing `{ domain }` (owner/admin) (204) |
| DELETE | `/companies/{companyId}/page/domain` | Remove domínio próprio (204) |
| GET | `/companies/{companyId}/integrations` | Integrações (`google_calendar, outlook, smtp, slack`) com status/conta/metadata |
| POST | `/companies/{companyId}/integrations/{kind}/connect` | Conecta integração `{ account?, metadata? }` (204) |
| POST | `/companies/{companyId}/integrations/{kind}/disconnect` | Desconecta integração (204) |
| POST | `/companies/{companyId}/integrations/sync` | Marca sincronização das integrações conectadas (204) |
| GET | `/companies/{companyId}/api-keys` | Lista chaves (prefixo, escopos, status, uso) |
| POST | `/companies/{companyId}/api-keys` | Cria chave `{ name, scopes[] }` → retorna `rawKey` uma única vez (201) |
| DELETE | `/companies/{companyId}/api-keys/{apiKeyId}` | Revoga chave (204) |
| GET | `/companies/{companyId}/webhooks` | Lista webhooks (sem segredo) |
| POST | `/companies/{companyId}/webhooks` | Cria webhook `{ url, events[], description? }` → retorna `secret` (201) |
| PATCH | `/webhooks/{webhookId}` | Atualiza `url`, `events`, `description`, `status` (204) |
| DELETE | `/webhooks/{webhookId}` | Remove webhook (204) |
| POST | `/webhooks/{webhookId}/test` | Registra entrega de teste (204) |
| GET | `/companies/{companyId}/webhooks/deliveries` | Entregas (`webhookId?`, `limit?`) |
| POST | `/companies/{companyId}/webhooks/{webhookId}/replay` | Reenvia últimas entregas (registra novas) (204) |
| POST | `/public/companies/{slug}/talent-pool` | **Anônimo.** Inscrição no banco de talentos `{ fullName, email, phone?, headline?, linkedinUrl?, consent: true }` (201) |
| GET | `/public/locations/autocomplete?q=` | **Anônimo.** Cidades distintas (`{ city, state }`) |

O dashboard da empresa (`GET /companies/{companyId}/dashboard`) passa a retornar o formato aninhado: `{ period, jobs{active,paused,closed}, applications{total,new,inReview}, funnel[], sources[], timeToHireDays, landingPage{views,clicks,conversion}, aiCredits{used,limit} }`.

### 31.4 Analytics

| Método | Rota | Descrição |
|---|---|---|
| POST | `/companies/{companyId}/analytics/export` | Solicita exportação `{ type, periodFrom, periodTo, format }` → `{ jobId, status, downloadUrl, fileName, sizeBytes, ... }` |
| GET | `/analytics/export/{exportJobId}` | Status/dados da exportação |
| GET | `/analytics/export/{exportJobId}/download` | Download do arquivo gerado |
| GET | `/companies/{companyId}/analytics/exports` | Histórico de exportações da empresa |

> A geração é síncrona e o conteúdo atual é CSV (formatos `pdf`/`xlsx` retornam o mesmo conteúdo com o nome solicitado).

### 31.5 Billing e dados fiscais

| Método | Rota | Descrição |
|---|---|---|
| GET | `/companies/{companyId}/subscription` | Assinatura atual + plano (`planCode, planName, status, billingCycle, priceCents, nextChargeAt, trialEndsAt, currentPeriodStart/End, paymentMethod`) |
| GET | `/companies/{companyId}/usage` | Uso vs. limites do plano: `{ activeJobs, seats, aiCredits }` |
| POST | `/companies/{companyId}/subscription/cancel` | Cancela ao fim do período (owner/admin) (204) |
| POST | `/companies/{companyId}/subscription/reactivate` | Reativa assinatura (204) |
| GET | `/companies/{companyId}/invoices` | Faturas da empresa (`number, competence, issuedAt, dueAt, paidAt, amountCents, status, paymentMethod, invoiceUrl, receiptUrl, nfeNumber, nfeUrl`) |
| GET | `/invoices/{invoiceId}` | Detalhe de fatura (valida vínculo com a empresa) |
| GET | `/companies/{companyId}/fiscal-data` | Dados fiscais (`legalName, cnpj, financeEmail, municipalRegistration`) |
| PATCH | `/companies/{companyId}/fiscal-data` | Atualiza dados fiscais (owner/admin) (204) |

`POST /companies/{companyId}/subscription/checkout` agora envia ao Asaas o valor real do plano/ciclo (anual ou mensal).

### 31.6 Currículos

| Método | Rota | Descrição |
|---|---|---|
| GET | `/resumes/{id}/download?format=pdf\|docx` | Renderiza e retorna o arquivo (PDF ou DOCX) do currículo do próprio candidato |
| POST | `/resumes/{id}/duplicate` | Duplica currículo → `{ id }` (201) |
| GET | `/applications/{applicationId}/resume?format=pdf\|docx` | Download do currículo anexado à candidatura (equipe da empresa ou o próprio candidato) |

### 31.7 Admin (`SuperAdmin`)

| Método | Rota | Descrição |
|---|---|---|
| GET | `/admin/overview` | Cockpit completo: MRR, ARR, empresas, candidatos, vagas, candidaturas/contratações 30d, churn, IA, moderação, LGPD, série de receita 12 meses, top empresas, alertas |
| GET | `/admin/metrics` | Série de métricas/receita |
| GET | `/admin/companies` | Lista paginada (`q, status, planCode, page, pageSize`) |
| GET | `/admin/companies/{id}` | Detalhe: plano, endereços, membros, estatísticas |
| GET | `/admin/users` | Lista paginada (`q, role, status, mfa, page, pageSize`) |
| GET | `/admin/users/{id}` | Detalhe: sessões, vínculos, consentimentos, solicitações LGPD |
| GET | `/admin/jobs` | Lista global paginada (`q, status, companyId`) |
| PATCH | `/admin/jobs/{id}/moderation` | Ação de moderação `{ action: pause\|close\|republish\|approve\|remove, reason? }` (auditada) (204) |
| GET | `/admin/applications` | Lista global de candidaturas (`status, companyId, jobId`) |
| GET | `/admin/plans` | Todos os planos (ativos e inativos) |
| POST | `/admin/plans` | Cria plano (201) |
| PATCH | `/admin/plans/{id}` | Atualiza plano (204) |
| GET | `/admin/subscriptions` | Assinaturas de todas as empresas |
| GET | `/admin/invoices` | Faturas de todas as empresas |
| GET | `/admin/ai/usage?days=30` | Uso/custo de IA: totais, por provedor, por modelo, por empresa |
| GET | `/admin/settings` | Configurações da plataforma |
| PATCH | `/admin/settings/{key}` | Cria/atualiza configuração `{ valueJson, description? }` (204) |
| GET | `/admin/health` | Saúde: checks (api, postgresql, worker) e métricas |
| POST | `/admin/moderation` | Cria caso de moderação |

`GET /admin/cockpit` passa a exigir a política `SuperAdmin`.

### 31.8 Detalhes enriquecidos e correções de contrato

- `GET /applications/{id}` retorna também `candidateName, candidateEmail, candidateHeadline, candidateSummary, candidateCity, candidateState, jobTitle, resumeId, resumeName`.
- `GET /jobs/{id}` retorna também `stages[]` e `screeningQuestions[]`.
- `GET /companies/{companyId}/dashboard` retorna a estrutura aninhada descrita em §31.3.
- `GET /public/companies/{slug}/jobs` retorna apenas vagas publicadas da empresa do slug.
- Rotas duplicadas removidas: `GET /search/jobs` (somente em `SearchEndpoints`) e `GET /jobs/{id}/stats` (somente em `PipelineEndpoints`, DTO completo).
