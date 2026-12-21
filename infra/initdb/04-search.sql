-- =============================================================================
-- Busca híbrida e matching (E16)
-- Triggers de search_vector + índices GIN (FTS) e ivfflat (pgvector)
-- =============================================================================

-- --- Vagas: search_vector (título A, área B, descrição/requisitos C) ---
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

DROP TRIGGER IF EXISTS trg_jobs_search_vector ON job.jobs;
CREATE TRIGGER trg_jobs_search_vector
BEFORE INSERT OR UPDATE OF title, area, description, requirements
ON job.jobs FOR EACH ROW EXECUTE FUNCTION job.jobs_search_vector_update();

CREATE INDEX IF NOT EXISTS ix_jobs_search ON job.jobs USING gin (search_vector);
CREATE INDEX IF NOT EXISTS ix_jobs_embedding ON job.jobs USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- --- Candidatos: search_vector (headline A, summary B, desired_role B) ---
CREATE OR REPLACE FUNCTION candidate.profiles_search_vector_update()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    NEW.search_vector :=
        setweight(to_tsvector('portuguese', coalesce(NEW.headline,'')), 'A') ||
        setweight(to_tsvector('portuguese', coalesce(NEW.summary,'')), 'B') ||
        setweight(to_tsvector('portuguese', coalesce(NEW.desired_role,'')), 'B');
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_search_vector ON candidate.candidate_profiles;
CREATE TRIGGER trg_profiles_search_vector
BEFORE INSERT OR UPDATE OF headline, summary, desired_role
ON candidate.candidate_profiles FOR EACH ROW EXECUTE FUNCTION candidate.profiles_search_vector_update();

CREATE INDEX IF NOT EXISTS ix_candidate_profiles_search ON candidate.candidate_profiles USING gin (search_vector);
CREATE INDEX IF NOT EXISTS ix_candidate_profiles_embedding ON candidate.candidate_profiles USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- --- pg_trgm para skills (autocomplete tolerante) ---
CREATE INDEX IF NOT EXISTS ix_skills_name_trgm ON job.skills USING gin (name gin_trgm_ops);