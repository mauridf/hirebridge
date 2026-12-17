-- Extensões obrigatórias do HireBridge (MODELAGEM_BANCO.md, seção 5)
-- Executado automaticamente pelo container na primeira inicialização.

CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- gen_random_uuid(), funções criptográficas
CREATE EXTENSION IF NOT EXISTS citext;     -- e-mail case-insensitive (iam.users.email)
CREATE EXTENSION IF NOT EXISTS vector;     -- pgvector: embeddings de vagas e perfis (1536d)
CREATE EXTENSION IF NOT EXISTS pg_trgm;    -- busca tolerante a erro (skills, nomes)
CREATE EXTENSION IF NOT EXISTS unaccent;   -- busca sem acento (português)
CREATE EXTENSION IF NOT EXISTS btree_gin;  -- índices GIN compostos

-- Verificação: lista as extensões instaladas
SELECT extname, extversion
FROM pg_extension
ORDER BY extname;