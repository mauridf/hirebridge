# Modelagem de Banco — HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Banco:** PostgreSQL 17 · **Extensões:** `pgcrypto`, `citext`, `vector`, `pg_trgm`, `unaccent`, `btree_gin`

---

## 1. Objetivo

Definir o modelo de dados do HireBridge: schemas, tabelas, relacionamentos, colunas, constraints, índices, RLS, migrations, retenção e projeções de leitura.

---

## 2. Escopo

**Cobre:** modelo relacional, DDL de referência, isolamento multi-tenant e desempenho.

**Não cobre:** contratos de API (ver [API_REFERENCE.md](API_REFERENCE.md)) e regras de negócio completas (ver [documento_HireBridge.md](documento_HireBridge.md#7-regras-de-negócio)).

---

## 3. Convenções

| Item | Convenção |
|---|---|
| Schema | Um por contexto: `iam`, `company`, `job`, `candidate`, `ats`, `content`, `ai`, `billing`, `analytics`, `notify`, `integration`, `admin` |
| Tabela | `snake_case`, plural |
| PK | `uuid` (UUID v7 gerado na aplicação; fallback `gen_random_uuid()`) |
| Analytics | `bigint generated always as identity` |
| Datas | `timestamptz` em UTC |
| Dinheiro | `integer` em centavos (`*_cents`) para billing; `numeric(12,2)` para salário exibido |
| Percentual | `numeric(5,2)` (0–100) |
| Geo | `numeric(9,6)` para lat/lng |
| Boolean | `boolean not null default false` |
| Enum | `text` + `CHECK` (ou tipo dedicado quando estável) |
| JSON | `jsonb` com validação na aplicação e `CHECK (jsonb_typeof(...) = 'object')` |
| Soft delete | `deleted_at timestamptz` |
| Auditoria | `created_at`, `updated_at`, `created_by`, `updated_by` |
| Nomes | Inglês no banco; UI em pt-BR |
| FK | `ON DELETE RESTRICT` por padrão; `CASCADE` apenas em filhos de composição |
| Índices | Sufixo `ix_`, único `ux_`, parcial com `WHERE` |

### 3.1 Trigger de `updated_at`

```sql
CREATE OR REPLACE FUNCTION admin.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
```

Aplicar em todas as tabelas com `updated_at`.

---

## 4. Diagrama ER (resumo)

```mermaid
erDiagram
    USERS ||--o{ COMPANY_MEMBERSHIPS : has
    COMPANIES ||--o{ COMPANY_MEMBERSHIPS : has
    COMPANIES ||--o{ COMPANY_ADDRESSES : has
    COMPANIES ||--o{ JOBS : publishes
    COMPANIES ||--o{ COMPANY_PAGES : owns
    COMPANIES ||--o{ SUBSCRIPTIONS : has
    USERS ||--o| CANDIDATE_PROFILES : has
    CANDIDATE_PROFILES ||--o{ CANDIDATE_EXPERIENCES : has
    CANDIDATE_PROFILES ||--o{ CANDIDATE_EDUCATION : has
    CANDIDATE_PROFILES ||--o{ CANDIDATE_SKILLS : has
    CANDIDATE_PROFILES ||--o{ CANDIDATE_RESUMES : has
    JOBS ||--o{ JOB_LOCATIONS : has
    JOBS ||--o{ JOB_SKILLS : requires
    JOBS ||--o{ JOB_STAGES : has
    JOBS ||--o{ JOB_SCREENING_QUESTIONS : has
    JOBS ||--o{ APPLICATIONS : receives
    CANDIDATE_PROFILES ||--o{ APPLICATIONS : submits
    APPLICATIONS ||--o{ APPLICATION_EVENTS : logs
    APPLICATIONS ||--o{ INTERVIEWS : schedules
    APPLICATIONS ||--o{ OFFERS : generates
    COMPANIES ||--o{ TALENT_POOL_ENTRIES : keeps
    USERS ||--o{ NOTIFICATIONS : receives
    COMPANIES ||--o{ AI_RUNS : consumes
    COMPANIES ||--o{ AUDIT_LOGS : scopes
```

---

## 5. DDL por schema

### 5.1 `iam`

```sql
CREATE SCHEMA IF NOT EXISTS iam;

CREATE TABLE iam.users (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email               citext NOT NULL,
    password_hash       text NOT NULL,
    full_name           text NOT NULL,
    phone_e164          text,
    avatar_url          text,
    locale              text NOT NULL DEFAULT 'pt-BR',
    timezone            text NOT NULL DEFAULT 'America/Sao_Paulo',
    status              text NOT NULL DEFAULT 'pending_verification'
                        CHECK (status IN ('pending_verification','active','suspended','deleted')),
    is_superadmin       boolean NOT NULL DEFAULT false,
    email_verified_at   timestamptz,
    mfa_enabled         boolean NOT NULL DEFAULT false,
    mfa_secret_enc      text,
    failed_login_count  integer NOT NULL DEFAULT 0,
    locked_until        timestamptz,
    last_login_at       timestamptz,
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now(),
    deleted_at          timestamptz,
    CONSTRAINT ux_users_email UNIQUE (email)
);

CREATE INDEX ix_users_status ON iam.users (status) WHERE deleted_at IS NULL;
CREATE INDEX ix_users_superadmin ON iam.users (id) WHERE is_superadmin = true;

CREATE TABLE iam.sessions (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             uuid NOT NULL REFERENCES iam.users(id) ON DELETE CASCADE,
    refresh_token_hash  text NOT NULL,
    user_agent          text,
    ip                  inet,
    company_id          uuid,
    expires_at          timestamptz NOT NULL,
    revoked_at          timestamptz,
    last_used_at        timestamptz,
    created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_sessions_user ON iam.sessions (user_id) WHERE revoked_at IS NULL;
CREATE INDEX ix_sessions_expires ON iam.sessions (expires_at);

CREATE TABLE iam.email_tokens (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES iam.users(id) ON DELETE CASCADE,
    kind        text NOT NULL CHECK (kind IN ('verify_email','reset_password','change_email')),
    token_hash  text NOT NULL,
    expires_at  timestamptz NOT NULL,
    used_at     timestamptz,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_email_tokens_user_kind ON iam.email_tokens (user_id, kind) WHERE used_at IS NULL;

CREATE TABLE iam.consents (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     uuid NOT NULL REFERENCES iam.users(id) ON DELETE CASCADE,
    type        text NOT NULL CHECK (type IN ('terms','privacy','application','talent_pool','marketing','analytics')),
    version     text NOT NULL,
    granted     boolean NOT NULL,
    ip          inet,
    user_agent  text,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_consents_user_type ON iam.consents (user_id, type, created_at DESC);

CREATE TABLE iam.login_attempts (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email       citext NOT NULL,
    ip          inet,
    success     boolean NOT NULL,
    reason      text,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_login_attempts_email_time ON iam.login_attempts (email, created_at DESC);
```

### 5.2 `company`

```sql
CREATE SCHEMA IF NOT EXISTS company;

CREATE TABLE company.companies (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    legal_name          text NOT NULL,
    trade_name          text NOT NULL,
    slug                text NOT NULL,
    cnpj                text,
    segment             text,
    size                text CHECK (size IN ('mei','micro','pequena','media','grande')),
    description         text,
    culture             text,
    founded_year        integer,
    website             text,
    email               citext,
    phone_e164          text,
    linkedin_url        text,
    instagram_url       text,
    logo_url            text,
    cover_url           text,
    primary_color       text,
    status              text NOT NULL DEFAULT 'active'
                        CHECK (status IN ('active','suspended','pending_verification','deleted')),
    verified_at         timestamptz,
    created_by          uuid REFERENCES iam.users(id),
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now(),
    deleted_at          timestamptz,
    CONSTRAINT ux_companies_slug UNIQUE (slug),
    CONSTRAINT ux_companies_cnpj UNIQUE (cnpj)
);

CREATE INDEX ix_companies_status ON company.companies (status) WHERE deleted_at IS NULL;
CREATE INDEX ix_companies_segment ON company.companies (segment);

CREATE TABLE company.company_addresses (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id      uuid NOT NULL REFERENCES company.companies(id) ON DELETE CASCADE,
    label           text NOT NULL DEFAULT 'Sede',
    zipcode         text NOT NULL,
    street          text NOT NULL,
    number          text,
    complement      text,
    district        text,
    city            text NOT NULL,
    state           text NOT NULL,
    country         text NOT NULL DEFAULT 'BR',
    latitude        numeric(9,6),
    longitude       numeric(9,6),
    geocoded_at     timestamptz,
    is_primary      boolean NOT NULL DEFAULT false,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_company_addresses_company ON company.company_addresses (company_id);
CREATE UNIQUE INDEX ux_company_addresses_primary ON company.company_addresses (company_id) WHERE is_primary;

CREATE TABLE company.company_contacts (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id  uuid NOT NULL REFERENCES company.companies(id) ON DELETE CASCADE,
    name        text NOT NULL,
    role        text,
    email       citext,
    phone_e164  text,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE company.company_memberships (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES iam.users(id) ON DELETE CASCADE,
    company_id  uuid NOT NULL REFERENCES company.companies(id) ON DELETE CASCADE,
    role        text NOT NULL CHECK (role IN ('owner','admin','recruiter','viewer')),
    status      text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','removed')),
    invited_by  uuid REFERENCES iam.users(id),
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ux_memberships_user_company UNIQUE (user_id, company_id)
);

CREATE INDEX ix_memberships_company ON company.company_memberships (company_id) WHERE status = 'active';
CREATE INDEX ix_memberships_user ON company.company_memberships (user_id) WHERE status = 'active';

CREATE TABLE company.company_invitations (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id      uuid NOT NULL REFERENCES company.companies(id) ON DELETE CASCADE,
    email           citext NOT NULL,
    role            text NOT NULL CHECK (role IN ('admin','recruiter','viewer')),
    token_hash      text NOT NULL,
    invited_by      uuid NOT NULL REFERENCES iam.users(id),
    expires_at      timestamptz NOT NULL,
    accepted_at     timestamptz,
    status          text NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','accepted','expired','revoked')),
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX ux_invitations_pending ON company.company_invitations (company_id, email)
WHERE status = 'pending';
CREATE INDEX ix_invitations_token ON company.company_invitations (token_hash);

CREATE TABLE company.company_follows (
    user_id     uuid NOT NULL REFERENCES iam.users(id) ON DELETE CASCADE,
    company_id  uuid NOT NULL REFERENCES company.companies(id) ON DELETE CASCADE,
    created_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, company_id)
);
```

### 5.3 `job`

```sql
CREATE SCHEMA IF NOT EXISTS job;

CREATE TABLE job.skills (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name        text NOT NULL,
    slug        text NOT NULL,
    category    text,
    aliases     text[] NOT NULL DEFAULT '{}',
    created_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ux_skills_slug UNIQUE (slug)
);

CREATE INDEX ix_skills_name_trgm ON job.skills USING gin (name gin_trgm_ops);

CREATE TABLE job.jobs (
    id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id              uuid NOT NULL REFERENCES company.companies(id),
    created_by              uuid NOT NULL REFERENCES iam.users(id),
    title                   text NOT NULL,
    slug                    text NOT NULL,
    area                    text,
    department              text,
    seniority               text NOT NULL CHECK (seniority IN ('estagio','junior','pleno','senior','especialista','lideranca')),
    education_level         text NOT NULL CHECK (education_level IN ('fundamental','medio','tecnico','superior_incompleto','superior','pos','mestrado','doutorado','livre')),
    work_model              text NOT NULL CHECK (work_model IN ('onsite','hybrid','remote')),
    work_period             text NOT NULL CHECK (work_period IN ('full_time','part_time','night','shift','flexible','rota')),
    contract_type           text NOT NULL CHECK (contract_type IN ('clt','pj','internship','apprentice','temporary','freelance','cooperative')),
    description             text NOT NULL,
    responsibilities        text,
    requirements            text,
    nice_to_have            text,
    salary_min_cents        integer CHECK (salary_min_cents >= 0),
    salary_max_cents        integer CHECK (salary_max_cents >= 0),
    salary_currency         text NOT NULL DEFAULT 'BRL',
    salary_period           text NOT NULL DEFAULT 'month' CHECK (salary_period IN ('month','year','hour','day')),
    salary_visible          boolean NOT NULL DEFAULT true,
    vacancies_count         integer NOT NULL DEFAULT 1 CHECK (vacancies_count > 0),
    is_pcd                  boolean NOT NULL DEFAULT false,
    is_confidential         boolean NOT NULL DEFAULT false,
    is_featured             boolean NOT NULL DEFAULT false,
    featured_until          timestamptz,
    status                  text NOT NULL DEFAULT 'draft'
                            CHECK (status IN ('draft','published','paused','closed','archived')),
    visibility              text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','unlisted')),
    published_at            timestamptz,
    expires_at              timestamptz,
    closed_at               timestamptz,
    contact_name            text NOT NULL,
    contact_email           citext NOT NULL,
    contact_phone           text,
    apply_limit             integer,
    require_resume          boolean NOT NULL DEFAULT true,
    require_cover_letter    boolean NOT NULL DEFAULT false,
    views_count             bigint NOT NULL DEFAULT 0,
    applications_count      bigint NOT NULL DEFAULT 0,
    search_vector           tsvector,
    embedding               vector(1536),
    ai_generated            boolean NOT NULL DEFAULT false,
    created_at              timestamptz NOT NULL DEFAULT now(),
    updated_at              timestamptz NOT NULL DEFAULT now(),
    deleted_at              timestamptz,
    CONSTRAINT ux_jobs_company_slug UNIQUE (company_id, slug),
    CONSTRAINT ck_jobs_salary_range CHECK (
        salary_min_cents IS NULL OR salary_max_cents IS NULL OR salary_min_cents <= salary_max_cents
    )
);

CREATE INDEX ix_jobs_company_status ON job.jobs (company_id, status, published_at DESC);
CREATE INDEX ix_jobs_published ON job.jobs (published_at DESC) WHERE status = 'published';
CREATE INDEX ix_jobs_search ON job.jobs USING gin (search_vector);
CREATE INDEX ix_jobs_embedding ON job.jobs USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
CREATE INDEX ix_jobs_location_model ON job.jobs (work_model, contract_type, seniority);

CREATE TABLE job.job_locations (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id          uuid NOT NULL REFERENCES job.jobs(id) ON DELETE CASCADE,
    label           text,
    zipcode         text,
    street          text,
    number          text,
    complement      text,
    district        text,
    city            text,
    state           text,
    country         text NOT NULL DEFAULT 'BR',
    latitude        numeric(9,6),
    longitude       numeric(9,6),
    is_remote_anywhere boolean NOT NULL DEFAULT false,
    is_primary      boolean NOT NULL DEFAULT false,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_job_locations_job ON job.job_locations (job_id);
CREATE INDEX ix_job_locations_geo ON job.job_locations (latitude, longitude);

CREATE TABLE job.job_skills (
    job_id          uuid NOT NULL REFERENCES job.jobs(id) ON DELETE CASCADE,
    skill_id        uuid NOT NULL REFERENCES job.skills(id),
    is_required     boolean NOT NULL DEFAULT true,
    weight          numeric(4,2) NOT NULL DEFAULT 1.00 CHECK (weight > 0 AND weight <= 5),
    min_years       numeric(4,1),
    level           text CHECK (level IN ('basico','intermediario','avancado','especialista')),
    PRIMARY KEY (job_id, skill_id)
);

CREATE INDEX ix_job_skills_skill ON job.job_skills (skill_id);

CREATE TABLE job.job_benefits (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id      uuid NOT NULL REFERENCES job.jobs(id) ON DELETE CASCADE,
    name        text NOT NULL,
    description text,
    value_cents integer,
    sort_order  integer NOT NULL DEFAULT 0
);

CREATE TABLE job.job_screening_questions (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id          uuid NOT NULL REFERENCES job.jobs(id) ON DELETE CASCADE,
    question        text NOT NULL,
    kind            text NOT NULL CHECK (kind IN ('text','single_choice','multi_choice','boolean','number')),
    options         jsonb,
    is_required     boolean NOT NULL DEFAULT true,
    is_knockout     boolean NOT NULL DEFAULT false,
    expected_answer text,
    sort_order      integer NOT NULL DEFAULT 0,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE job.job_stages (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id      uuid NOT NULL REFERENCES job.jobs(id) ON DELETE CASCADE,
    name        text NOT NULL,
    kind        text NOT NULL CHECK (kind IN ('screening','interview','assessment','offer','hired','rejected','talent_pool')),
    sort_order  integer NOT NULL,
    sla_days    integer,
    is_default  boolean NOT NULL DEFAULT false,
    created_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ux_job_stages_order UNIQUE (job_id, sort_order)
);

CREATE TABLE job.saved_jobs (
    user_id     uuid NOT NULL REFERENCES iam.users(id) ON DELETE CASCADE,
    job_id      uuid NOT NULL REFERENCES job.jobs(id) ON DELETE CASCADE,
    created_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, job_id)
);

CREATE TABLE job.job_alerts (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES iam.users(id) ON DELETE CASCADE,
    name        text NOT NULL,
    filters     jsonb NOT NULL DEFAULT '{}'::jsonb,
    frequency   text NOT NULL DEFAULT 'daily' CHECK (frequency IN ('instant','daily','weekly')),
    is_active   boolean NOT NULL DEFAULT true,
    last_sent_at timestamptz,
    created_at  timestamptz NOT NULL DEFAULT now(),
    CHECK (jsonb_typeof(filters) = 'object')
);
```

### 5.4 `candidate`

```sql
CREATE SCHEMA IF NOT EXISTS candidate;

CREATE TABLE candidate.candidate_profiles (
    user_id             uuid PRIMARY KEY REFERENCES iam.users(id) ON DELETE CASCADE,
    headline            text,
    summary             text,
    birth_date          date,
    pronouns            text,
    zipcode             text,
    street              text,
    number              text,
    complement          text,
    district            text,
    city                text,
    state               text,
    country             text NOT NULL DEFAULT 'BR',
    latitude            numeric(9,6),
    longitude           numeric(9,6),
    linkedin_url        text,
    github_url          text,
    portfolio_url       text,
    website_url         text,
    desired_role        text,
    desired_seniority   text,
    desired_salary_cents integer,
    salary_currency     text NOT NULL DEFAULT 'BRL',
    availability        text CHECK (availability IN ('immediate','15_days','30_days','60_days','90_days')),
    willing_to_relocate boolean NOT NULL DEFAULT false,
    visibility          text NOT NULL DEFAULT 'private'
                        CHECK (visibility IN ('private','applied_only','public')),
    completeness        smallint NOT NULL DEFAULT 0 CHECK (completeness BETWEEN 0 AND 100),
    ats_score           smallint CHECK (ats_score BETWEEN 0 AND 100),
    is_pcd              boolean NOT NULL DEFAULT false,
    pcd_description     text,
    gender              text,
    race_color          text,
    search_vector       tsvector,
    embedding           vector(1536),
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now(),
    deleted_at          timestamptz
);

CREATE INDEX ix_candidate_profiles_visibility ON candidate.candidate_profiles (visibility);
CREATE INDEX ix_candidate_profiles_search ON candidate.candidate_profiles USING gin (search_vector);
CREATE INDEX ix_candidate_profiles_embedding ON candidate.candidate_profiles USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

CREATE TABLE candidate.candidate_experiences (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES candidate.candidate_profiles(user_id) ON DELETE CASCADE,
    company_name    text NOT NULL,
    title           text NOT NULL,
    employment_type text,
    location        text,
    work_model      text,
    start_date      date NOT NULL,
    end_date        date,
    is_current      boolean NOT NULL DEFAULT false,
    description     text,
    achievements    jsonb NOT NULL DEFAULT '[]'::jsonb,
    skills          text[] NOT NULL DEFAULT '{}',
    sort_order      integer NOT NULL DEFAULT 0,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ck_experience_dates CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE INDEX ix_experiences_user ON candidate.candidate_experiences (user_id, start_date DESC);

CREATE TABLE candidate.candidate_education (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES candidate.candidate_profiles(user_id) ON DELETE CASCADE,
    institution     text NOT NULL,
    degree          text NOT NULL,
    field_of_study  text,
    level           text NOT NULL CHECK (level IN ('fundamental','medio','tecnico','superior','pos','mestrado','doutorado','livre')),
    start_year      integer,
    end_year        integer,
    status          text NOT NULL DEFAULT 'completed' CHECK (status IN ('in_progress','completed','incomplete')),
    description     text,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_education_user ON candidate.candidate_education (user_id, end_year DESC);

CREATE TABLE candidate.candidate_skills (
    user_id         uuid NOT NULL REFERENCES candidate.candidate_profiles(user_id) ON DELETE CASCADE,
    skill_id        uuid NOT NULL REFERENCES job.skills(id),
    level           text NOT NULL DEFAULT 'intermediario'
                    CHECK (level IN ('basico','intermediario','avancado','especialista')),
    years_experience numeric(4,1),
    evidence        text,
    PRIMARY KEY (user_id, skill_id)
);

CREATE INDEX ix_candidate_skills_skill ON candidate.candidate_skills (skill_id);

CREATE TABLE candidate.candidate_languages (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES candidate.candidate_profiles(user_id) ON DELETE CASCADE,
    language    text NOT NULL,
    proficiency text NOT NULL CHECK (proficiency IN ('basico','intermediario','avancado','fluente','nativo')),
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE candidate.candidate_certifications (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES candidate.candidate_profiles(user_id) ON DELETE CASCADE,
    name            text NOT NULL,
    issuer          text,
    issue_date      date,
    expiry_date     date,
    credential_url  text,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE candidate.candidate_projects (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES candidate.candidate_profiles(user_id) ON DELETE CASCADE,
    name        text NOT NULL,
    description text,
    url         text,
    stack       text[] NOT NULL DEFAULT '{}',
    start_date  date,
    end_date    date,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE candidate.candidate_preferences (
    user_id             uuid PRIMARY KEY REFERENCES candidate.candidate_profiles(user_id) ON DELETE CASCADE,
    desired_titles      text[] NOT NULL DEFAULT '{}',
    desired_locations   text[] NOT NULL DEFAULT '{}',
    desired_work_models text[] NOT NULL DEFAULT '{}',
    desired_contracts   text[] NOT NULL DEFAULT '{}',
    desired_industries  text[] NOT NULL DEFAULT '{}',
    min_salary_cents    integer,
    availability        text,
    relocate            boolean NOT NULL DEFAULT false,
    updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE candidate.candidate_documents (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES candidate.candidate_profiles(user_id) ON DELETE CASCADE,
    kind            text NOT NULL CHECK (kind IN ('resume','portfolio','certificate','other')),
    file_id         uuid NOT NULL,
    original_name   text,
    parsed_text     text,
    parsed_data     jsonb,
    is_primary      boolean NOT NULL DEFAULT false,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE candidate.candidate_resumes (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES candidate.candidate_profiles(user_id) ON DELETE CASCADE,
    name            text NOT NULL,
    template        text NOT NULL DEFAULT 'classic',
    target_job_id   uuid REFERENCES job.jobs(id) ON DELETE SET NULL,
    content         jsonb NOT NULL,
    status          text NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft','ready','processing','failed')),
    ats_score       smallint CHECK (ats_score BETWEEN 0 AND 100),
    ats_report      jsonb,
    pdf_file_id     uuid,
    docx_file_id    uuid,
    is_primary      boolean NOT NULL DEFAULT false,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now(),
    CHECK (jsonb_typeof(content) = 'object')
);

CREATE INDEX ix_resumes_user ON candidate.candidate_resumes (user_id, updated_at DESC);
```

### 5.5 `ats`

```sql
CREATE SCHEMA IF NOT EXISTS ats;

CREATE TABLE ats.applications (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id              uuid NOT NULL REFERENCES job.jobs(id),
    company_id          uuid NOT NULL REFERENCES company.companies(id),
    candidate_id        uuid NOT NULL REFERENCES candidate.candidate_profiles(user_id),
    stage_id            uuid REFERENCES job.job_stages(id),
    status              text NOT NULL DEFAULT 'received'
                        CHECK (status IN ('received','screening','interview','offer','hired','rejected','withdrawn','talent_pool')),
    source              text NOT NULL DEFAULT 'direct'
                        CHECK (source IN ('landing_page','search','direct','referral','ai_match','import','talent_pool')),
    resume_id           uuid REFERENCES candidate.candidate_resumes(id),
    cover_letter        text,
    match_score         smallint CHECK (match_score BETWEEN 0 AND 100),
    match_breakdown     jsonb,
    rejection_reason    text,
    rejected_by         uuid REFERENCES iam.users(id),
    rejected_at         timestamptz,
    withdrawn_at        timestamptz,
    hired_at            timestamptz,
    applied_at          timestamptz NOT NULL DEFAULT now(),
    last_stage_at       timestamptz NOT NULL DEFAULT now(),
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ux_applications_job_candidate UNIQUE (job_id, candidate_id)
);

CREATE INDEX ix_applications_company_status ON ats.applications (company_id, status, applied_at DESC);
CREATE INDEX ix_applications_job_stage ON ats.applications (job_id, stage_id);
CREATE INDEX ix_applications_candidate ON ats.applications (candidate_id, applied_at DESC);

CREATE TABLE ats.application_answers (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id  uuid NOT NULL REFERENCES ats.applications(id) ON DELETE CASCADE,
    question_id     uuid NOT NULL REFERENCES job.job_screening_questions(id),
    answer          jsonb NOT NULL,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ats.application_events (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    application_id  uuid NOT NULL REFERENCES ats.applications(id) ON DELETE CASCADE,
    type            text NOT NULL,
    from_status     text,
    to_status       text,
    from_stage_id   uuid,
    to_stage_id     uuid,
    actor_id        uuid REFERENCES iam.users(id),
    note            text,
    metadata        jsonb,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_application_events_app ON ats.application_events (application_id, created_at);

CREATE TABLE ats.application_notes (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id  uuid NOT NULL REFERENCES ats.applications(id) ON DELETE CASCADE,
    author_id       uuid NOT NULL REFERENCES iam.users(id),
    body            text NOT NULL,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ats.interviews (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id  uuid NOT NULL REFERENCES ats.applications(id) ON DELETE CASCADE,
    company_id      uuid NOT NULL REFERENCES company.companies(id),
    title           text NOT NULL,
    kind            text NOT NULL CHECK (kind IN ('screening','hr','technical','panel','final')),
    scheduled_at    timestamptz NOT NULL,
    duration_min    integer NOT NULL CHECK (duration_min BETWEEN 15 AND 480),
    modality        text NOT NULL CHECK (modality IN ('remote','onsite','phone')),
    location        text,
    meeting_url     text,
    status          text NOT NULL DEFAULT 'scheduled'
                    CHECK (status IN ('scheduled','completed','canceled','no_show')),
    created_by      uuid NOT NULL REFERENCES iam.users(id),
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_interviews_company_date ON ats.interviews (company_id, scheduled_at);

CREATE TABLE ats.interview_feedback (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    interview_id    uuid NOT NULL REFERENCES ats.interviews(id) ON DELETE CASCADE,
    interviewer_id  uuid NOT NULL REFERENCES iam.users(id),
    scorecard       jsonb NOT NULL,
    recommendation  text CHECK (recommendation IN ('advance','hold','reject')),
    notes           text,
    submitted_at    timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ux_feedback_interviewer UNIQUE (interview_id, interviewer_id)
);

CREATE TABLE ats.offers (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id  uuid NOT NULL REFERENCES ats.applications(id) ON DELETE CASCADE,
    company_id      uuid NOT NULL REFERENCES company.companies(id),
    title           text NOT NULL,
    salary_cents    integer NOT NULL CHECK (salary_cents > 0),
    currency        text NOT NULL DEFAULT 'BRL',
    contract_type   text NOT NULL,
    benefits        jsonb NOT NULL DEFAULT '[]'::jsonb,
    start_date      date,
    expires_at      timestamptz NOT NULL,
    status          text NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft','sent','accepted','declined','expired','canceled')),
    sent_at         timestamptz,
    responded_at    timestamptz,
    response_ip     inet,
    response_hash   text,
    created_by      uuid NOT NULL REFERENCES iam.users(id),
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_offers_application ON ats.offers (application_id);
CREATE INDEX ix_offers_expires ON ats.offers (expires_at) WHERE status = 'sent';

CREATE TABLE ats.talent_pool_entries (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id      uuid NOT NULL REFERENCES company.companies(id) ON DELETE CASCADE,
    candidate_id    uuid NOT NULL REFERENCES candidate.candidate_profiles(user_id) ON DELETE CASCADE,
    source          text NOT NULL DEFAULT 'application',
    tags            text[] NOT NULL DEFAULT '{}',
    notes           text,
    consent_id      bigint REFERENCES iam.consents(id),
    expires_at      timestamptz NOT NULL,
    created_by      uuid NOT NULL REFERENCES iam.users(id),
    created_at      timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ux_talent_pool_company_candidate UNIQUE (company_id, candidate_id)
);

CREATE INDEX ix_talent_pool_company ON ats.talent_pool_entries (company_id, expires_at);
```

### 5.6 `content`

```sql
CREATE SCHEMA IF NOT EXISTS content;

CREATE TABLE content.company_pages (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id      uuid NOT NULL REFERENCES company.companies(id) ON DELETE CASCADE,
    slug            text NOT NULL,
    headline        text,
    subheadline     text,
    about           text,
    culture         text,
    benefits        jsonb NOT NULL DEFAULT '[]'::jsonb,
    sections        jsonb NOT NULL DEFAULT '[]'::jsonb,
    theme           jsonb NOT NULL DEFAULT '{}'::jsonb,
    seo             jsonb NOT NULL DEFAULT '{}'::jsonb,
    status          text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
    custom_domain   text,
    domain_verified_at timestamptz,
    published_at    timestamptz,
    views_count     bigint NOT NULL DEFAULT 0,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ux_company_pages_company UNIQUE (company_id),
    CONSTRAINT ux_company_pages_slug UNIQUE (slug),
    CONSTRAINT ux_company_pages_domain UNIQUE (custom_domain)
);

CREATE TABLE content.page_versions (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    page_id     uuid NOT NULL REFERENCES content.company_pages(id) ON DELETE CASCADE,
    version     integer NOT NULL,
    snapshot    jsonb NOT NULL,
    created_by  uuid NOT NULL REFERENCES iam.users(id),
    created_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ux_page_versions UNIQUE (page_id, version)
);

CREATE TABLE content.candidate_pages (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES candidate.candidate_profiles(user_id) ON DELETE CASCADE,
    slug        text NOT NULL,
    headline    text,
    about       text,
    sections    jsonb NOT NULL DEFAULT '[]'::jsonb,
    theme       jsonb NOT NULL DEFAULT '{}'::jsonb,
    seo         jsonb NOT NULL DEFAULT '{}'::jsonb,
    status      text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
    published_at timestamptz,
    views_count bigint NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ux_candidate_pages_user UNIQUE (user_id),
    CONSTRAINT ux_candidate_pages_slug UNIQUE (slug)
);
```

> **Slugs públicos:** `company.companies.slug` identifica a empresa; `content.company_pages.slug` é o slug da landing (por padrão igual ao da empresa; alteração exige redirect 301). `content.candidate_pages.slug` é o slug do perfil público do candidato. Apenas um slug publicado é resolvido por rota.

### 5.7 `ai`

```sql
CREATE SCHEMA IF NOT EXISTS ai;

CREATE TABLE ai.ai_runs (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid REFERENCES iam.users(id),
    company_id      uuid REFERENCES company.companies(id),
    feature         text NOT NULL,
    provider        text NOT NULL,
    model           text NOT NULL,
    status          text NOT NULL CHECK (status IN ('success','failed','timeout','blocked')),
    input_tokens    integer,
    output_tokens   integer,
    cost_usd        numeric(10,6),
    latency_ms      integer,
    prompt_hash     text,
    request_id      text,
    error_code      text,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_ai_runs_company_time ON ai.ai_runs (company_id, created_at DESC);
CREATE INDEX ix_ai_runs_feature_time ON ai.ai_runs (feature, created_at DESC);

CREATE TABLE ai.ai_artifacts (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id          uuid REFERENCES ai.ai_runs(id),
    user_id         uuid REFERENCES iam.users(id),
    company_id      uuid REFERENCES company.companies(id),
    kind            text NOT NULL,
    entity_type     text,
    entity_id       uuid,
    content         jsonb NOT NULL,
    status          text NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft','accepted','discarded')),
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ai.ai_feedback (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    artifact_id uuid NOT NULL REFERENCES ai.ai_artifacts(id) ON DELETE CASCADE,
    user_id     uuid NOT NULL REFERENCES iam.users(id),
    rating      smallint CHECK (rating BETWEEN 1 AND 5),
    comment     text,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ai.ai_usage_counters (
    scope_type  text NOT NULL CHECK (scope_type IN ('company','user')),
    scope_id    uuid NOT NULL,
    period      date NOT NULL,
    feature     text NOT NULL,
    used        integer NOT NULL DEFAULT 0,
    limit_value integer,
    updated_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (scope_type, scope_id, period, feature)
);
```

### 5.8 `billing`

```sql
CREATE SCHEMA IF NOT EXISTS billing;

CREATE TABLE billing.plans (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code                text NOT NULL,
    audience            text NOT NULL CHECK (audience IN ('company','candidate')),
    name                text NOT NULL,
    description         text,
    price_month_cents   integer NOT NULL DEFAULT 0,
    price_year_cents    integer NOT NULL DEFAULT 0,
    currency            text NOT NULL DEFAULT 'BRL',
    limits              jsonb NOT NULL DEFAULT '{}'::jsonb,
    features            jsonb NOT NULL DEFAULT '[]'::jsonb,
    is_active           boolean NOT NULL DEFAULT true,
    sort_order          integer NOT NULL DEFAULT 0,
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ux_plans_code UNIQUE (code)
);

CREATE TABLE billing.subscriptions (
    id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id              uuid REFERENCES company.companies(id),
    user_id                 uuid REFERENCES iam.users(id),
    plan_id                 uuid NOT NULL REFERENCES billing.plans(id),
    status                  text NOT NULL DEFAULT 'trialing'
                            CHECK (status IN ('trialing','active','past_due','canceled','paused','expired')),
    provider                text NOT NULL DEFAULT 'asaas' CHECK (provider IN ('asaas','stripe','manual')),
    provider_customer_id    text,
    provider_subscription_id text,
    trial_ends_at           timestamptz,
    current_period_start    timestamptz,
    current_period_end      timestamptz,
    cancel_at_period_end    boolean NOT NULL DEFAULT false,
    canceled_at             timestamptz,
    created_at              timestamptz NOT NULL DEFAULT now(),
    updated_at              timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ck_subscription_scope CHECK (
        (company_id IS NOT NULL AND user_id IS NULL) OR
        (company_id IS NULL AND user_id IS NOT NULL)
    )
);

CREATE UNIQUE INDEX ux_subscriptions_company_active ON billing.subscriptions (company_id)
WHERE company_id IS NOT NULL AND status IN ('trialing','active','past_due');
CREATE UNIQUE INDEX ux_subscriptions_user_active ON billing.subscriptions (user_id)
WHERE user_id IS NOT NULL AND status IN ('trialing','active','past_due');

CREATE TABLE billing.invoices (
    id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    subscription_id     uuid NOT NULL REFERENCES billing.subscriptions(id),
    provider_invoice_id text,
    status              text NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','paid','overdue','canceled','refunded')),
    amount_cents        integer NOT NULL CHECK (amount_cents >= 0),
    currency            text NOT NULL DEFAULT 'BRL',
    due_date            date NOT NULL,
    paid_at             timestamptz,
    pdf_url             text,
    external_reference  text,
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_invoices_subscription ON billing.invoices (subscription_id, due_date DESC);

CREATE TABLE billing.payment_events (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    provider        text NOT NULL,
    event_id        text NOT NULL,
    type            text NOT NULL,
    payload         jsonb NOT NULL,
    processed_at    timestamptz,
    error           text,
    created_at      timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ux_payment_events_provider_event UNIQUE (provider, event_id)
);

CREATE TABLE billing.credit_ledger (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    company_id      uuid REFERENCES company.companies(id),
    user_id         uuid REFERENCES iam.users(id),
    delta           integer NOT NULL,
    balance_after   integer NOT NULL,
    reason          text NOT NULL,
    reference_type  text,
    reference_id    uuid,
    expires_at      timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT ck_credit_scope CHECK (
        (company_id IS NOT NULL AND user_id IS NULL) OR
        (company_id IS NULL AND user_id IS NOT NULL)
    )
);

CREATE INDEX ix_credit_ledger_company ON billing.credit_ledger (company_id, created_at DESC);
CREATE INDEX ix_credit_ledger_user ON billing.credit_ledger (user_id, created_at DESC);

CREATE TABLE billing.coupons (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code            text NOT NULL,
    discount_type   text NOT NULL CHECK (discount_type IN ('percent','fixed')),
    discount_value  integer NOT NULL,
    max_redemptions integer,
    redemptions     integer NOT NULL DEFAULT 0,
    valid_from      timestamptz,
    valid_until     timestamptz,
    is_active       boolean NOT NULL DEFAULT true,
    CONSTRAINT ux_coupons_code UNIQUE (code)
);
```

### 5.9 `analytics`

```sql
CREATE SCHEMA IF NOT EXISTS analytics;

CREATE TABLE analytics.events (
    id              bigint GENERATED ALWAYS AS IDENTITY,
    company_id      uuid,
    user_id         uuid,
    session_id      text,
    event_name      text NOT NULL,
    entity_type     text,
    entity_id       uuid,
    properties      jsonb NOT NULL DEFAULT '{}'::jsonb,
    occurred_at     timestamptz NOT NULL DEFAULT now(),
    ip_hash         text,
    user_agent_hash text,
    PRIMARY KEY (id, occurred_at)
) PARTITION BY RANGE (occurred_at);

CREATE TABLE analytics.events_2026_12 PARTITION OF analytics.events
FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

CREATE INDEX ix_events_company_time ON analytics.events (company_id, occurred_at DESC);
CREATE INDEX ix_events_name_time ON analytics.events (event_name, occurred_at DESC);
CREATE INDEX ix_events_properties ON analytics.events USING gin (properties);

CREATE TABLE analytics.daily_company_metrics (
    company_id          uuid NOT NULL REFERENCES company.companies(id) ON DELETE CASCADE,
    day                 date NOT NULL,
    active_jobs         integer NOT NULL DEFAULT 0,
    new_jobs            integer NOT NULL DEFAULT 0,
    job_views           integer NOT NULL DEFAULT 0,
    landing_views       integer NOT NULL DEFAULT 0,
    applications        integer NOT NULL DEFAULT 0,
    interviews          integer NOT NULL DEFAULT 0,
    offers              integer NOT NULL DEFAULT 0,
    hires               integer NOT NULL DEFAULT 0,
    avg_match_score     numeric(5,2),
    avg_time_to_hire_days numeric(6,2),
    PRIMARY KEY (company_id, day)
);

CREATE TABLE analytics.daily_platform_metrics (
    day                 date PRIMARY KEY,
    active_companies    integer NOT NULL DEFAULT 0,
    new_companies       integer NOT NULL DEFAULT 0,
    active_candidates   integer NOT NULL DEFAULT 0,
    new_candidates      integer NOT NULL DEFAULT 0,
    published_jobs      integer NOT NULL DEFAULT 0,
    applications        integer NOT NULL DEFAULT 0,
    hires               integer NOT NULL DEFAULT 0,
    mrr_cents           bigint NOT NULL DEFAULT 0,
    ai_runs             integer NOT NULL DEFAULT 0,
    ai_cost_usd         numeric(12,4) NOT NULL DEFAULT 0
);
```

### 5.10 `notify`

```sql
CREATE SCHEMA IF NOT EXISTS notify;

CREATE TABLE notify.notifications (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES iam.users(id) ON DELETE CASCADE,
    type        text NOT NULL,
    title       text NOT NULL,
    body        text NOT NULL,
    action_url  text,
    data        jsonb,
    channel     text NOT NULL DEFAULT 'in_app' CHECK (channel IN ('in_app','email','push')),
    read_at     timestamptz,
    sent_at     timestamptz,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_notifications_user_unread ON notify.notifications (user_id, created_at DESC)
WHERE read_at IS NULL;

CREATE TABLE notify.notification_preferences (
    user_id     uuid NOT NULL REFERENCES iam.users(id) ON DELETE CASCADE,
    type        text NOT NULL,
    in_app      boolean NOT NULL DEFAULT true,
    email       boolean NOT NULL DEFAULT true,
    digest      boolean NOT NULL DEFAULT false,
    updated_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, type)
);

CREATE TABLE notify.email_log (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     uuid REFERENCES iam.users(id),
    to_email    citext NOT NULL,
    template    text NOT NULL,
    subject     text NOT NULL,
    provider    text,
    provider_id text,
    status      text NOT NULL CHECK (status IN ('queued','sent','delivered','bounced','failed')),
    error       text,
    created_at  timestamptz NOT NULL DEFAULT now()
);
```

### 5.11 `integration`

```sql
CREATE SCHEMA IF NOT EXISTS integration;

CREATE TABLE integration.files (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id      uuid REFERENCES company.companies(id),
    user_id         uuid REFERENCES iam.users(id),
    owner_type      text NOT NULL,
    owner_id        uuid,
    kind            text NOT NULL,
    storage_key     text NOT NULL,
    original_name   text,
    mime_type       text NOT NULL,
    size_bytes      bigint NOT NULL CHECK (size_bytes > 0),
    checksum_sha256 text,
    visibility      text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','public')),
    scan_status     text NOT NULL DEFAULT 'pending' CHECK (scan_status IN ('pending','clean','infected','failed')),
    uploaded_by     uuid REFERENCES iam.users(id),
    created_at      timestamptz NOT NULL DEFAULT now(),
    deleted_at      timestamptz
);

CREATE INDEX ix_files_owner ON integration.files (owner_type, owner_id);
CREATE INDEX ix_files_scan ON integration.files (scan_status) WHERE scan_status = 'pending';

CREATE TABLE integration.webhooks (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id      uuid NOT NULL REFERENCES company.companies(id) ON DELETE CASCADE,
    url             text NOT NULL,
    secret_enc      text NOT NULL,
    events          text[] NOT NULL,
    is_active       boolean NOT NULL DEFAULT true,
    last_success_at timestamptz,
    failure_count   integer NOT NULL DEFAULT 0,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE integration.webhook_deliveries (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    webhook_id      uuid NOT NULL REFERENCES integration.webhooks(id) ON DELETE CASCADE,
    event_id        uuid NOT NULL,
    event_type      text NOT NULL,
    payload         jsonb NOT NULL,
    response_status integer,
    response_body   text,
    attempts        integer NOT NULL DEFAULT 1,
    next_retry_at   timestamptz,
    delivered_at    timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_webhook_deliveries_retry ON integration.webhook_deliveries (next_retry_at)
WHERE delivered_at IS NULL;

CREATE TABLE integration.api_keys (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id  uuid NOT NULL REFERENCES company.companies(id) ON DELETE CASCADE,
    name        text NOT NULL,
    key_prefix  text NOT NULL,
    key_hash    text NOT NULL,
    scopes      text[] NOT NULL DEFAULT '{}',
    last_used_at timestamptz,
    expires_at  timestamptz,
    revoked_at  timestamptz,
    created_by  uuid NOT NULL REFERENCES iam.users(id),
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_api_keys_prefix ON integration.api_keys (key_prefix);

CREATE TABLE integration.outbox_messages (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    type        text NOT NULL,
    version     integer NOT NULL DEFAULT 1,
    payload     jsonb NOT NULL,
    occurred_at timestamptz NOT NULL DEFAULT now(),
    processed_at timestamptz,
    attempts    integer NOT NULL DEFAULT 0,
    last_error  text,
    next_retry_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_outbox_pending ON integration.outbox_messages (next_retry_at)
WHERE processed_at IS NULL;

CREATE TABLE integration.idempotency_keys (
    key             text PRIMARY KEY,
    user_id         uuid,
    endpoint        text NOT NULL,
    request_hash    text NOT NULL,
    response_code   integer,
    response_body   jsonb,
    created_at      timestamptz NOT NULL DEFAULT now(),
    expires_at      timestamptz NOT NULL
);
```

### 5.12 `admin`

```sql
CREATE SCHEMA IF NOT EXISTS admin;

CREATE TABLE admin.platform_settings (
    key         text PRIMARY KEY,
    value       jsonb NOT NULL,
    description text,
    updated_by  uuid REFERENCES iam.users(id),
    updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE admin.feature_flags (
    key             text PRIMARY KEY,
    description     text,
    is_enabled      boolean NOT NULL DEFAULT false,
    rollout_percent smallint NOT NULL DEFAULT 0 CHECK (rollout_percent BETWEEN 0 AND 100),
    audience        jsonb NOT NULL DEFAULT '{}'::jsonb,
    updated_by      uuid REFERENCES iam.users(id),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE admin.moderation_cases (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id     uuid REFERENCES iam.users(id),
    entity_type     text NOT NULL CHECK (entity_type IN ('job','company','candidate_page')),
    entity_id       uuid NOT NULL,
    company_id      uuid REFERENCES company.companies(id),
    reason          text NOT NULL,
    details         text,
    status          text NOT NULL DEFAULT 'open'
                    CHECK (status IN ('open','reviewing','resolved','dismissed')),
    resolution      text,
    reviewed_by     uuid REFERENCES iam.users(id),
    reviewed_at     timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_moderation_status ON admin.moderation_cases (status, created_at);

CREATE TABLE admin.lgpd_requests (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES iam.users(id),
    type            text NOT NULL CHECK (type IN ('access','export','delete','anonymize','correct')),
    status          text NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','processing','completed','rejected')),
    notes           text,
    file_id         uuid,
    requested_at    timestamptz NOT NULL DEFAULT now(),
    due_at          timestamptz NOT NULL,
    completed_at    timestamptz,
    handled_by      uuid REFERENCES iam.users(id)
);

CREATE INDEX ix_lgpd_status ON admin.lgpd_requests (status, due_at);

CREATE TABLE admin.audit_logs (
    id              bigint GENERATED ALWAYS AS IDENTITY,
    actor_user_id   uuid,
    actor_role      text,
    company_id      uuid,
    action          text NOT NULL,
    entity_type     text NOT NULL,
    entity_id       uuid,
    before          jsonb,
    after           jsonb,
    ip              inet,
    user_agent      text,
    request_id      text,
    reason          text,
    created_at      timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

CREATE TABLE admin.audit_logs_2026_12 PARTITION OF admin.audit_logs
FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

CREATE INDEX ix_audit_company_time ON admin.audit_logs (company_id, created_at DESC);
CREATE INDEX ix_audit_actor_time ON admin.audit_logs (actor_user_id, created_at DESC);
CREATE INDEX ix_audit_entity ON admin.audit_logs (entity_type, entity_id, created_at DESC);
```

---

## 6. Índices e performance

### 6.1 Índices críticos

| Tabela | Índice | Uso |
|---|---|---|
| `job.jobs` | `(company_id, status, published_at desc)` | Lista de vagas da empresa |
| `job.jobs` | GIN `search_vector` | Busca textual |
| `job.jobs` | ivfflat `embedding` | Busca semântica |
| `ats.applications` | `(company_id, status, applied_at desc)` | Pipeline |
| `ats.applications` | `(job_id, stage_id)` | Kanban |
| `ats.applications` | `(candidate_id, applied_at desc)` | Minhas candidaturas |
| `candidate.candidate_profiles` | GIN `search_vector` | Busca de talentos |
| `analytics.events` | `(company_id, occurred_at desc)` | Funil |
| `admin.audit_logs` | `(company_id, created_at desc)` | Auditoria |
| `notify.notifications` | parcial `read_at is null` | Badge |

### 6.2 `search_vector` de vagas

```sql
CREATE OR REPLACE FUNCTION job.jobs_search_vector_update()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('portuguese', coalesce(NEW.title,'')), 'A') ||
    setweight(to_tsvector('portuguese', coalesce(NEW.area,'')), 'B') ||
    setweight(to_tsvector('portuguese', coalesce(NEW.description,'')), 'C') ||
    setweight(to_tsvector('portuguese', coalesce(NEW.requirements,'')), 'C');
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_jobs_search_vector
BEFORE INSERT OR UPDATE OF title, area, description, requirements
ON job.jobs FOR EACH ROW EXECUTE FUNCTION job.jobs_search_vector_update();
```

### 6.3 Consultas quentes

**Funil por vaga**

```sql
SELECT s.name, count(a.id) AS total
FROM job.job_stages s
LEFT JOIN ats.applications a ON a.stage_id = s.id
WHERE s.job_id = @jobId
GROUP BY s.id, s.name, s.sort_order
ORDER BY s.sort_order;
```

**Time to hire**

```sql
SELECT
  percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM (hired_at - applied_at))/86400) AS median_days,
  avg(extract(epoch FROM (hired_at - applied_at))/86400) AS avg_days
FROM ats.applications
WHERE company_id = @companyId AND status = 'hired' AND hired_at >= @from;
```

**Matérias-primas de matching**

```sql
SELECT js.skill_id, js.is_required, js.weight, cs.level, cs.years_experience
FROM job.job_skills js
LEFT JOIN candidate.candidate_skills cs
  ON cs.skill_id = js.skill_id AND cs.user_id = @candidateId
WHERE js.job_id = @jobId;
```

---

## 7. Row-Level Security

### 7.1 Habilitar

```sql
ALTER TABLE job.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ats.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE company.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate.candidate_profiles ENABLE ROW LEVEL SECURITY;
-- repetir para todas as tabelas operacionais
```

### 7.2 Política por empresa

```sql
CREATE POLICY tenant_isolation ON job.jobs
USING (
  current_setting('app.is_superadmin', true) = 'true'
  OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
)
WITH CHECK (
  current_setting('app.is_superadmin', true) = 'true'
  OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
);
```

### 7.3 Política por candidato

```sql
CREATE POLICY candidate_self ON candidate.candidate_profiles
USING (user_id = nullif(current_setting('app.user_id', true), '')::uuid)
WITH CHECK (user_id = nullif(current_setting('app.user_id', true), '')::uuid);
```

### 7.4 Candidaturas

```sql
CREATE POLICY application_company ON ats.applications
USING (
  current_setting('app.is_superadmin', true) = 'true'
  OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
  OR candidate_id = nullif(current_setting('app.user_id', true), '')::uuid
);
```

### 7.5 Leitura pública

- Role `hb_public` (sem login) lê apenas:
  - `job.jobs` com `status = 'published'` e `deleted_at is null`.
  - `company.companies` com `status = 'active'`.
  - `content.company_pages` com `status = 'published'`.
  - `content.candidate_pages` com `status = 'published'`.
- Sem acesso a candidaturas, currículos, contatos ou analytics.

```sql
CREATE POLICY public_jobs ON job.jobs FOR SELECT TO hb_public
USING (status = 'published' AND deleted_at IS NULL AND visibility = 'public');
```

### 7.6 Funções `security definer`

Para joins que precisam cruzar dados (ex.: empresa vendo o candidato de uma candidatura), criar views com `security_barrier` e `security definer` restritas, nunca conceder acesso direto à tabela.

```sql
CREATE VIEW ats.v_application_candidates
WITH (security_barrier = true) AS
SELECT a.id AS application_id, a.company_id, a.job_id,
       p.user_id AS candidate_id, p.headline, p.city, p.state,
       p.visibility, u.full_name, u.email, u.phone_e164
FROM ats.applications a
JOIN candidate.candidate_profiles p ON p.user_id = a.candidate_id
JOIN iam.users u ON u.id = a.candidate_id;
```

> A view só deve ser consultada com o contexto definido. O acesso é concedido ao role da aplicação, não ao público.

---

## 8. Migrations

### 8.1 Estratégia

- EF Core Migrations para DDL.
- Scripts SQL idempotentes para extensões, schemas, funções e RLS.
- Ordem: extensões → schemas → tabelas → índices → funções/triggers → RLS → seeds.
- Nunca alterar migration aplicada; criar nova.
- Deploy compatível para trás (expand/contract).

### 8.2 Exemplo de migration

```bash
dotnet ef migrations add AddJobEmbedding \
  --project src/HireBridge.Infrastructure \
  --startup-project src/HireBridge.Api

dotnet ef database update \
  --project src/HireBridge.Infrastructure \
  --startup-project src/HireBridge.Api
```

### 8.3 Seeds

- Planos (Free, Growth, Scale, Enterprise; Free/Pro candidato).
- Skills iniciais (~200).
- Feature flags.
- SuperAdmin (via variável de ambiente, senha forte, troca obrigatória).
- Templates de e-mail.
- Configurações de plataforma.

Seed idempotente por chave natural (`code`, `slug`, `key`).

---

## 9. Particionamento e retenção

### 9.1 Partições

| Tabela | Partição | Retenção |
|---|---|---|
| `analytics.events` | Mensal | 25 meses |
| `admin.audit_logs` | Mensal | 24 meses |
| `notify.notifications` | (fase 2) | 12 meses |
| `notify.email_log` | (fase 2) | 6 meses |

Criação automática de partição via job mensal (`CreateNextPartition`).

### 9.2 Retenção

| Dado | Regra |
|---|---|
| Candidatura encerrada | Anonimizar após 24 meses |
| Currículo | Excluir 6 meses após exclusão da conta |
| Talent pool | Expira em 12 meses; renovação com consentimento |
| Arquivos órfãos | Purgar após 30 dias |
| Sessões expiradas | Purgar após 30 dias |
| Tokens usados | Purgar após 30 dias |
| Idempotency keys | 7 dias |
| Logs de e-mail | 6 meses |
| Analytics bruto | 25 meses |
| Auditoria | 2 anos |
| Financeiro | 5 anos |

### 9.3 Job de retenção

```sql
-- Exemplo: anonimizar candidaturas antigas
UPDATE ats.applications
SET cover_letter = NULL,
    match_breakdown = NULL,
    rejection_reason = 'anonimizado'
WHERE status IN ('rejected','withdrawn')
  AND updated_at < now() - interval '24 months';
```

---

## 10. Projeções de leitura

| Projeção | Atualização | Uso |
|---|---|---|
| `analytics.daily_company_metrics` | Job horário | Dashboard da empresa |
| `analytics.daily_platform_metrics` | Job horário | Cockpit |
| `job.jobs.search_vector` | Trigger | Busca |
| `candidate.candidate_profiles.search_vector` | Trigger | Busca de talentos |
| `jobs.embedding` | Job ao publicar/editar | Busca semântica |
| `candidate_profiles.embedding` | Job ao atualizar perfil | Matching |
| `ats.v_application_candidates` | View | Pipeline |
| `company.v_dashboard` | View | Métricas rápidas |

### 10.1 View de dashboard

```sql
CREATE VIEW company.v_dashboard AS
SELECT
  c.id AS company_id,
  count(DISTINCT j.id) FILTER (WHERE j.status = 'published') AS active_jobs,
  count(a.id) FILTER (WHERE a.applied_at >= now() - interval '30 days') AS applications_30d,
  count(a.id) FILTER (WHERE a.status = 'hired' AND a.hired_at >= now() - interval '30 days') AS hires_30d
FROM company.companies c
LEFT JOIN job.jobs j ON j.company_id = c.id
LEFT JOIN ats.applications a ON a.company_id = c.id
GROUP BY c.id;
```

---

## 11. Glossário de banco

| Termo | Significado |
|---|---|
| `company_id` | Discriminador de tenant |
| `app.company_id` | Variável de sessão para RLS |
| `app.is_superadmin` | Bypass auditado de RLS |
| `search_vector` | `tsvector` para full-text |
| `embedding` | Vetor 1536d para similaridade |
| `outbox_messages` | Fila transacional de eventos |
| `idempotency_keys` | Deduplicação de POST |
| `credit_ledger` | Extrato de créditos de IA |

---

## 12. Documentos relacionados

- [ARQUITETURA_HireBridge.md](ARQUITETURA_HireBridge.md)
- [API_REFERENCE.md](API_REFERENCE.md)
- [SECURITY.md](SECURITY.md)
- [IA_E_MATCHING.md](IA_E_MATCHING.md)
- [DEPLOY.md](DEPLOY.md)
