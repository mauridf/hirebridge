-- =============================================================================
-- Row-Level Security (RLS) — HireBridge
-- Defesa em profundidade: além do query filter do EF Core, o PostgreSQL
-- aplica RLS usando as variáveis de sessão app.user_id, app.company_id,
-- app.is_superadmin (definidas pelo TenantSessionInterceptor).
-- =============================================================================

-- Role da aplicação (usada pela API) e role pública (leitura anônima).
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hb_app') THEN
        CREATE ROLE hb_app NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hb_public') THEN
        CREATE ROLE hb_public NOLOGIN;
    END IF;
END
$$;

-- Concede uso dos schemas à role da aplicação
GRANT USAGE ON SCHEMA iam, company, job, candidate, ats, content, ai, billing, analytics, notify, integration, admin TO hb_app;
GRANT USAGE ON SCHEMA job, company, content TO hb_public;

-- Concede privilégios nas tabelas existentes (IAM) à role da aplicação
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA iam TO hb_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA iam TO hb_app;

-- Default privileges para tabelas futuras (criadas nas próximas migrations)
ALTER DEFAULT PRIVILEGES IN SCHEMA iam GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO hb_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iam GRANT USAGE, SELECT ON SEQUENCES TO hb_app;

-- =============================================================================
-- RLS em iam.users: cada usuário vê apenas a si; SuperAdmin vê tudo.
-- (Candidato/empresa acessam via endpoints; a API roda como hb_app.)
-- =============================================================================
ALTER TABLE iam.users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS users_self_or_superadmin ON iam.users;
CREATE POLICY users_self_or_superadmin ON iam.users
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR id = nullif(current_setting('app.user_id', true), '')::uuid
);

-- =============================================================================
-- RLS em iam.sessions: cada usuário vê apenas suas sessões.
-- =============================================================================
ALTER TABLE iam.sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS sessions_self ON iam.sessions;
CREATE POLICY sessions_self ON iam.sessions
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

-- =============================================================================
-- RLS em iam.email_tokens: cada usuário vê apenas seus tokens.
-- =============================================================================
ALTER TABLE iam.email_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS email_tokens_self ON iam.email_tokens;
CREATE POLICY email_tokens_self ON iam.email_tokens
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

-- =============================================================================
-- RLS em iam.consents: cada usuário vê apenas seus consentimentos.
-- =============================================================================
ALTER TABLE iam.consents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS consents_self ON iam.consents;
CREATE POLICY consents_self ON iam.consents
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

-- =============================================================================
-- iam.login_attempts: escrita pela aplicação (login), leitura só SuperAdmin.
-- =============================================================================
ALTER TABLE iam.login_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS login_attempts_insert ON iam.login_attempts;
CREATE POLICY login_attempts_insert ON iam.login_attempts
FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS login_attempts_superadmin_select ON iam.login_attempts;
CREATE POLICY login_attempts_superadmin_select ON iam.login_attempts
FOR SELECT USING (current_setting('app.is_superadmin', true) = 'true');

-- =============================================================================
-- RLS tenant para company.* (E08)
-- A empresa é o tenant. Filhos (addresses, memberships, invitations, follows)
-- são acessados apenas no contexto da empresa ativa.
-- =============================================================================

ALTER TABLE company.company_addresses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS company_addresses_tenant ON company.company_addresses;
CREATE POLICY company_addresses_tenant ON company.company_addresses
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
);

ALTER TABLE company.company_memberships ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS company_memberships_tenant ON company.company_memberships;
CREATE POLICY company_memberships_tenant ON company.company_memberships
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
);

ALTER TABLE company.company_invitations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS company_invitations_tenant ON company.company_invitations;
CREATE POLICY company_invitations_tenant ON company.company_invitations
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
);

ALTER TABLE company.company_follows ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS company_follows_tenant ON company.company_follows;
CREATE POLICY company_follows_tenant ON company.company_follows
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

-- companies: leitura pública (landing) + tenant
ALTER TABLE company.companies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS companies_select ON company.companies;
CREATE POLICY companies_select ON company.companies FOR SELECT
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR id = nullif(current_setting('app.company_id', true), '')::uuid
    OR (status = 'active' AND deleted_at IS NULL)
);
DROP POLICY IF EXISTS companies_write ON company.companies;
CREATE POLICY companies_write ON company.companies
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR id = nullif(current_setting('app.company_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR id = nullif(current_setting('app.company_id', true), '')::uuid
);

-- =============================================================================
-- Exemplo de política tenant (será replicada nas tabelas job.*, ats.*, etc.
-- quando forem criadas nas E08-E15):
--
-- ALTER TABLE job.jobs ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY jobs_tenant_isolation ON job.jobs
-- USING (
--   current_setting('app.is_superadmin', true) = 'true'
--   OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
-- )
-- WITH CHECK (
--   current_setting('app.is_superadmin', true) = 'true'
--   OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
-- );
-- =============================================================================