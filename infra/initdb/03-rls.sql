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
-- RLS tenant para job.* (E09)
-- =============================================================================
ALTER TABLE job.jobs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS jobs_tenant ON job.jobs;
CREATE POLICY jobs_tenant ON job.jobs
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
    OR (status = 'Published' AND deleted_at IS NULL AND visibility = 'Public')
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
);

ALTER TABLE job.job_locations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS job_locations_tenant ON job.job_locations;
CREATE POLICY job_locations_tenant ON job.job_locations
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM job.jobs j WHERE j.id = job_locations.job_id
               AND j.company_id = nullif(current_setting('app.company_id', true), '')::uuid)
    OR EXISTS (SELECT 1 FROM job.jobs j WHERE j.id = job_locations.job_id
               AND j.status = 'Published' AND j.deleted_at IS NULL AND j.visibility = 'Public')
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM job.jobs j WHERE j.id = job_locations.job_id
               AND j.company_id = nullif(current_setting('app.company_id', true), '')::uuid)
);

-- job_skills, job_benefits, job_screening_questions, job_stages seguem o mesmo padrão via job_id
ALTER TABLE job.job_skills ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS job_skills_tenant ON job.job_skills;
CREATE POLICY job_skills_tenant ON job.job_skills
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM job.jobs j WHERE j.id = job_skills.job_id
               AND (j.company_id = nullif(current_setting('app.company_id', true), '')::uuid
                    OR (j.status = 'Published' AND j.deleted_at IS NULL AND j.visibility = 'Public')))
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM job.jobs j WHERE j.id = job_skills.job_id
               AND j.company_id = nullif(current_setting('app.company_id', true), '')::uuid)
);

ALTER TABLE job.job_benefits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS job_benefits_tenant ON job.job_benefits;
CREATE POLICY job_benefits_tenant ON job.job_benefits
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM job.jobs j WHERE j.id = job_benefits.job_id
               AND (j.company_id = nullif(current_setting('app.company_id', true), '')::uuid
                    OR (j.status = 'Published' AND j.deleted_at IS NULL AND j.visibility = 'Public')))
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM job.jobs j WHERE j.id = job_benefits.job_id
               AND j.company_id = nullif(current_setting('app.company_id', true), '')::uuid)
);

ALTER TABLE job.job_screening_questions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS job_screening_questions_tenant ON job.job_screening_questions;
CREATE POLICY job_screening_questions_tenant ON job.job_screening_questions
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM job.jobs j WHERE j.id = job_screening_questions.job_id
               AND j.company_id = nullif(current_setting('app.company_id', true), '')::uuid)
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM job.jobs j WHERE j.id = job_screening_questions.job_id
               AND j.company_id = nullif(current_setting('app.company_id', true), '')::uuid)
);

ALTER TABLE job.job_stages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS job_stages_tenant ON job.job_stages;
CREATE POLICY job_stages_tenant ON job.job_stages
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM job.jobs j WHERE j.id = job_stages.job_id
               AND (j.company_id = nullif(current_setting('app.company_id', true), '')::uuid
                    OR (j.status = 'Published' AND j.deleted_at IS NULL AND j.visibility = 'Public')))
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM job.jobs j WHERE j.id = job_stages.job_id
               AND j.company_id = nullif(current_setting('app.company_id', true), '')::uuid)
);

-- Leitura pública de vagas publicadas
GRANT SELECT ON job.jobs, job.job_locations, job.job_skills, job.job_benefits, job.job_stages TO hb_public;

ALTER TABLE content.company_pages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS company_pages_tenant ON content.company_pages;
CREATE POLICY company_pages_tenant ON content.company_pages
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
    OR status = 'Published'
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
);

ALTER TABLE content.page_versions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS page_versions_tenant ON content.page_versions;
CREATE POLICY page_versions_tenant ON content.page_versions
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM content.company_pages p WHERE p.id = page_versions.page_id
               AND p.company_id = nullif(current_setting('app.company_id', true), '')::uuid)
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM content.company_pages p WHERE p.id = page_versions.page_id
               AND p.company_id = nullif(current_setting('app.company_id', true), '')::uuid)
);

ALTER TABLE content.candidate_pages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS candidate_pages_tenant ON content.candidate_pages;
CREATE POLICY candidate_pages_tenant ON content.candidate_pages
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
    OR status = 'Published'
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

GRANT SELECT ON content.company_pages, content.candidate_pages TO hb_public;

-- =============================================================================
-- RLS para candidate.* (E11)
-- Cada candidato vê apenas seus próprios dados. Empresas acessam via
-- candidaturas (E13) ou perfil público (opt-in, status = Published).
-- =============================================================================
ALTER TABLE candidate.candidate_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS candidate_profiles_self ON candidate.candidate_profiles;
CREATE POLICY candidate_profiles_self ON candidate.candidate_profiles
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
    OR visibility = 'Public'
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

ALTER TABLE candidate.candidate_experiences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS candidate_experiences_self ON candidate.candidate_experiences;
CREATE POLICY candidate_experiences_self ON candidate.candidate_experiences
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

ALTER TABLE candidate.candidate_education ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS candidate_education_self ON candidate.candidate_education;
CREATE POLICY candidate_education_self ON candidate.candidate_education
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

ALTER TABLE candidate.candidate_skills ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS candidate_skills_self ON candidate.candidate_skills;
CREATE POLICY candidate_skills_self ON candidate.candidate_skills
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

ALTER TABLE candidate.candidate_languages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS candidate_languages_self ON candidate.candidate_languages;
CREATE POLICY candidate_languages_self ON candidate.candidate_languages
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

ALTER TABLE candidate.candidate_certifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS candidate_certifications_self ON candidate.candidate_certifications;
CREATE POLICY candidate_certifications_self ON candidate.candidate_certifications
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

ALTER TABLE candidate.candidate_projects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS candidate_projects_self ON candidate.candidate_projects;
CREATE POLICY candidate_projects_self ON candidate.candidate_projects
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

ALTER TABLE candidate.candidate_preferences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS candidate_preferences_self ON candidate.candidate_preferences;
CREATE POLICY candidate_preferences_self ON candidate.candidate_preferences
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

ALTER TABLE candidate.candidate_documents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS candidate_documents_self ON candidate.candidate_documents;
CREATE POLICY candidate_documents_self ON candidate.candidate_documents
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

ALTER TABLE candidate.candidate_resumes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS candidate_resumes_self ON candidate.candidate_resumes;
CREATE POLICY candidate_resumes_self ON candidate.candidate_resumes
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

ALTER TABLE ats.applications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS applications_tenant ON ats.applications;
CREATE POLICY applications_tenant ON ats.applications
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
    OR candidate_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
    OR candidate_id = nullif(current_setting('app.user_id', true), '')::uuid
);

-- Filhos (answers, events, notes) via EXISTS no application
ALTER TABLE ats.application_answers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS application_answers_tenant ON ats.application_answers;
CREATE POLICY application_answers_tenant ON ats.application_answers
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM ats.applications a WHERE a.id = application_answers.application_id
               AND (a.company_id = nullif(current_setting('app.company_id', true), '')::uuid
                    OR a.candidate_id = nullif(current_setting('app.user_id', true), '')::uuid))
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM ats.applications a WHERE a.id = application_answers.application_id
               AND a.candidate_id = nullif(current_setting('app.user_id', true), '')::uuid)
);

ALTER TABLE ats.application_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS application_events_tenant ON ats.application_events;
CREATE POLICY application_events_tenant ON ats.application_events
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM ats.applications a WHERE a.id = application_events.application_id
               AND (a.company_id = nullif(current_setting('app.company_id', true), '')::uuid
                    OR a.candidate_id = nullif(current_setting('app.user_id', true), '')::uuid))
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM ats.applications a WHERE a.id = application_events.application_id
               AND (a.company_id = nullif(current_setting('app.company_id', true), '')::uuid
                    OR a.candidate_id = nullif(current_setting('app.user_id', true), '')::uuid))
);

ALTER TABLE ats.application_notes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS application_notes_tenant ON ats.application_notes;
CREATE POLICY application_notes_tenant ON ats.application_notes
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM ats.applications a WHERE a.id = application_notes.application_id
               AND a.company_id = nullif(current_setting('app.company_id', true), '')::uuid)
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM ats.applications a WHERE a.id = application_notes.application_id
               AND a.company_id = nullif(current_setting('app.company_id', true), '')::uuid)
);

ALTER TABLE ats.talent_pool_entries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS talent_pool_tenant ON ats.talent_pool_entries;
CREATE POLICY talent_pool_tenant ON ats.talent_pool_entries
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
    OR candidate_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
);

ALTER TABLE ats.interviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS interviews_tenant ON ats.interviews;
CREATE POLICY interviews_tenant ON ats.interviews
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
    OR EXISTS (SELECT 1 FROM ats.applications a WHERE a.id = interviews.application_id
               AND a.candidate_id = nullif(current_setting('app.user_id', true), '')::uuid)
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
);

ALTER TABLE ats.interview_feedback ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS interview_feedback_tenant ON ats.interview_feedback;
CREATE POLICY interview_feedback_tenant ON ats.interview_feedback
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM ats.interviews i WHERE i.id = interview_feedback.interview_id
               AND i.company_id = nullif(current_setting('app.company_id', true), '')::uuid)
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM ats.interviews i WHERE i.id = interview_feedback.interview_id
               AND i.company_id = nullif(current_setting('app.company_id', true), '')::uuid)
);

ALTER TABLE ats.offers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS offers_tenant ON ats.offers;
CREATE POLICY offers_tenant ON ats.offers
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
    OR EXISTS (SELECT 1 FROM ats.applications a WHERE a.id = offers.application_id
               AND a.candidate_id = nullif(current_setting('app.user_id', true), '')::uuid)
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
    OR EXISTS (SELECT 1 FROM ats.applications a WHERE a.id = offers.application_id
               AND a.candidate_id = nullif(current_setting('app.user_id', true), '')::uuid)
);

--ai
ALTER TABLE ai.ai_runs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ai_runs_tenant ON ai.ai_runs;
CREATE POLICY ai_runs_tenant ON ai.ai_runs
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

ALTER TABLE ai.ai_artifacts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ai_artifacts_tenant ON ai.ai_artifacts;
CREATE POLICY ai_artifacts_tenant ON ai.ai_artifacts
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

ALTER TABLE ai.ai_feedback ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ai_feedback_self ON ai.ai_feedback;
CREATE POLICY ai_feedback_self ON ai.ai_feedback
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

ALTER TABLE ai.ai_usage_counters ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ai_usage_counters_tenant ON ai.ai_usage_counters;
CREATE POLICY ai_usage_counters_tenant ON ai.ai_usage_counters
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR (scope_type = 'company' AND scope_id = nullif(current_setting('app.company_id', true), '')::uuid)
    OR (scope_type = 'user' AND scope_id = nullif(current_setting('app.user_id', true), '')::uuid)
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR (scope_type = 'company' AND scope_id = nullif(current_setting('app.company_id', true), '')::uuid)
    OR (scope_type = 'user' AND scope_id = nullif(current_setting('app.user_id', true), '')::uuid)
);

--analytics
ALTER TABLE analytics.events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS analytics_events_tenant ON analytics.events;
CREATE POLICY analytics_events_tenant ON analytics.events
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

ALTER TABLE analytics.daily_company_metrics ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS daily_company_metrics_tenant ON analytics.daily_company_metrics;
CREATE POLICY daily_company_metrics_tenant ON analytics.daily_company_metrics
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
);

ALTER TABLE analytics.daily_platform_metrics ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS daily_platform_metrics_superadmin ON analytics.daily_platform_metrics;
CREATE POLICY daily_platform_metrics_superadmin ON analytics.daily_platform_metrics
USING (current_setting('app.is_superadmin', true) = 'true')
WITH CHECK (current_setting('app.is_superadmin', true) = 'true');

--billing
ALTER TABLE billing.subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS subscriptions_tenant ON billing.subscriptions;
CREATE POLICY subscriptions_tenant ON billing.subscriptions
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

ALTER TABLE billing.invoices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS invoices_tenant ON billing.invoices;
CREATE POLICY invoices_tenant ON billing.invoices
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR EXISTS (SELECT 1 FROM billing.subscriptions s WHERE s.id = invoices.subscription_id
               AND (s.company_id = nullif(current_setting('app.company_id', true), '')::uuid
                    OR s.user_id = nullif(current_setting('app.user_id', true), '')::uuid))
)
WITH CHECK (current_setting('app.is_superadmin', true) = 'true');

ALTER TABLE billing.credit_ledger ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS credit_ledger_tenant ON billing.credit_ledger;
CREATE POLICY credit_ledger_tenant ON billing.credit_ledger
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR company_id = nullif(current_setting('app.company_id', true), '')::uuid
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (current_setting('app.is_superadmin', true) = 'true');

ALTER TABLE billing.plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS plans_public_read ON billing.plans;
CREATE POLICY plans_public_read ON billing.plans FOR SELECT USING (true);

ALTER TABLE billing.payment_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS payment_events_superadmin ON billing.payment_events;
CREATE POLICY payment_events_superadmin ON billing.payment_events USING (current_setting('app.is_superadmin', true) = 'true');

--admin
ALTER TABLE admin.audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS audit_logs_superadmin ON admin.audit_logs;
CREATE POLICY audit_logs_superadmin ON admin.audit_logs
USING (current_setting('app.is_superadmin', true) = 'true')
WITH CHECK (current_setting('app.is_superadmin', true) = 'true');

ALTER TABLE admin.moderation_cases ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS moderation_cases_superadmin ON admin.moderation_cases;
CREATE POLICY moderation_cases_superadmin ON admin.moderation_cases
USING (current_setting('app.is_superadmin', true) = 'true'
       OR company_id = nullif(current_setting('app.company_id', true), '')::uuid)
WITH CHECK (current_setting('app.is_superadmin', true) = 'true');

ALTER TABLE admin.lgpd_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS lgpd_requests_superadmin ON admin.lgpd_requests;
CREATE POLICY lgpd_requests_superadmin ON admin.lgpd_requests
USING (current_setting('app.is_superadmin', true) = 'true'
       OR user_id = nullif(current_setting('app.user_id', true), '')::uuid)
WITH CHECK (current_setting('app.is_superadmin', true) = 'true');

ALTER TABLE admin.feature_flags ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS feature_flags_read ON admin.feature_flags;
DROP POLICY IF EXISTS feature_flags_write ON admin.feature_flags;
CREATE POLICY feature_flags_read ON admin.feature_flags FOR SELECT USING (true);
CREATE POLICY feature_flags_write ON admin.feature_flags
WITH CHECK (current_setting('app.is_superadmin', true) = 'true');

ALTER TABLE admin.platform_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS platform_settings_superadmin ON admin.platform_settings;
CREATE POLICY platform_settings_superadmin ON admin.platform_settings
USING (current_setting('app.is_superadmin', true) = 'true')
WITH CHECK (current_setting('app.is_superadmin', true) = 'true');

--notify
ALTER TABLE notify.notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS notifications_self ON notify.notifications;
CREATE POLICY notifications_self ON notify.notifications
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

ALTER TABLE notify.notification_preferences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS notification_preferences_self ON notify.notification_preferences;
CREATE POLICY notification_preferences_self ON notify.notification_preferences
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
);

ALTER TABLE notify.email_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS email_log_self ON notify.email_log;
CREATE POLICY email_log_self ON notify.email_log
USING (
    current_setting('app.is_superadmin', true) = 'true'
    OR user_id = nullif(current_setting('app.user_id', true), '')::uuid
)
WITH CHECK (current_setting('app.is_superadmin', true) = 'true');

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
