-- Índices adicionais para endpoints quentes (ARQUITETURA seção 19.2)
-- Dashboard da empresa: aplicações por empresa + data
-- (sem predicado parcial: now() não é IMMUTABLE e não pode ser usado em índice parcial)
CREATE INDEX IF NOT EXISTS ix_applications_company_applied
  ON ats.applications (company_id, applied_at DESC);

-- Pipeline: aplicações por vaga + etapa
CREATE INDEX IF NOT EXISTS ix_applications_job_stage_status
  ON ats.applications (job_id, stage_id, status);

-- Candidaturas do candidato: por candidato + data
CREATE INDEX IF NOT EXISTS ix_applications_candidate_applied
  ON ats.applications (candidate_id, applied_at DESC);

-- Entrevistas: por empresa + data
CREATE INDEX IF NOT EXISTS ix_interviews_company_scheduled
  ON ats.interviews (company_id, scheduled_at);

-- Ofertas: por candidato (via application) — parcial
CREATE INDEX IF NOT EXISTS ix_offers_expires_sent
  ON ats.offers (expires_at)
  WHERE status = 'Sent';

-- Eventos de analytics: por empresa + nome + data (composto)
CREATE INDEX IF NOT EXISTS ix_events_company_name_time
  ON analytics.events (company_id, event_name, occurred_at DESC);

-- Notificações: não lidas por usuário (parcial)
CREATE INDEX IF NOT EXISTS ix_notifications_unread
  ON notify.notifications (user_id, created_at DESC)
  WHERE read_at IS NULL;

-- Audit logs: por empresa + ação + data
CREATE INDEX IF NOT EXISTS ix_audit_company_action_time
  ON admin.audit_logs (company_id, action, created_at DESC);