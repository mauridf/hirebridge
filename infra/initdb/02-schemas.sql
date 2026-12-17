-- Schemas por contexto (MODELAGEM_BANCO.md, seção 3 e 5)
-- Um schema por bounded context do DDD.

CREATE SCHEMA IF NOT EXISTS iam;          -- Identidade, sessões, consentimentos
CREATE SCHEMA IF NOT EXISTS company;      -- Empresas, endereços, membros, convites
CREATE SCHEMA IF NOT EXISTS job;          -- Vagas, skills, etapas, perguntas
CREATE SCHEMA IF NOT EXISTS candidate;    -- Perfis, experiências, currículos
CREATE SCHEMA IF NOT EXISTS ats;          -- Candidaturas, entrevistas, propostas
CREATE SCHEMA IF NOT EXISTS content;      -- Landing pages, versões
CREATE SCHEMA IF NOT EXISTS ai;           -- Runs, artefatos, uso
CREATE SCHEMA IF NOT EXISTS billing;      -- Planos, assinaturas, faturas
CREATE SCHEMA IF NOT EXISTS analytics;    -- Eventos, métricas diárias
CREATE SCHEMA IF NOT EXISTS notify;       -- Notificações, preferências, e-mail log
CREATE SCHEMA IF NOT EXISTS integration;  -- Arquivos, webhooks, API keys, outbox
CREATE SCHEMA IF NOT EXISTS admin;        -- Configurações, flags, moderação, auditoria, LGPD

-- Função utilitária: atualiza updated_at automaticamente (MODELAGEM_BANCO.md, seção 3.1)
CREATE OR REPLACE FUNCTION admin.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Verificação
SELECT schema_name
FROM information_schema.schemata
WHERE schema_name IN (
  'iam','company','job','candidate','ats','content',
  'ai','billing','analytics','notify','integration','admin'
)
ORDER BY schema_name;