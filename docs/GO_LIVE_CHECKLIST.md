# Go-Live Checklist — HireBridge v1.0.0

**Data alvo:** 2027-01-04 · **Responsável:** Engenharia + Operações.

---

## 1. Infraestrutura
- [ ] Domínios e TLS (api.hirebridge.com.br, hirebridge.com.br).
- [ ] SPF, DKIM e DMARC configurados no Resend.
- [ ] Variáveis de produção no Render (API, Worker, Web).
- [ ] Secrets no GitHub Actions (deploy hooks, DB URL).
- [ ] R2 com CORS correto para o domínio.
- [ ] Asaas em produção + webhook configurado.
- [ ] OpenAI/Groq com chaves de produção.
- [ ] Sentry + Better Stack configurados.

## 2. Banco de dados
- [ ] Migrations aplicadas (`dotnet ef database update`).
- [ ] Seeds (planos, skills, feature flags, SuperAdmin).
- [ ] RLS aplicada (`.\scripts\apply-rls.ps1` ou via deploy).
- [ ] Índices de performance aplicados (`05-performance.sql`).
- [ ] Backup inicial feito e restore testado.

## 3. Segurança
- [ ] SuperAdmin criado com MFA obrigatório.
- [ ] Pentest sem crítico.
- [ ] `gitleaks` verde no CI.
- [ ] `dotnet list package --vulnerable` verde.
- [ ] Headers de segurança (CSP, HSTS).
- [ ] Rate limit ativo.
- [ ] Logs sem PII.
- [ ] Auditoria de ações sensíveis.
- [ ] `docs/SECURITY_CHECKLIST.md` revisado.

## 4. LGPD
- [ ] Política de privacidade publicada (`/legal/privacidade`).
- [ ] Termos de uso publicados (`/legal/termos`).
- [ ] DPO publicado no site.
- [ ] Canal de privacidade (`privacidade@hirebridge.com.br`).
- [ ] Exportação e exclusão testadas.
- [ ] Retenção automática (`RetentionJob`) rodando.
- [ ] RIPD aprovado (`docs/LGPD.md`).

## 5. Qualidade
- [ ] Testes unitários verdes (cobertura ≥ 75% line).
- [ ] Testes de integração (IDOR/RLS) verdes.
- [ ] Schemathesis verde.
- [ ] k6 dentro das metas (p95 busca < 400ms, candidatura < 500ms, dashboard < 800ms).
- [ ] 10 E2E verdes (quando o frontend estiver pronto).
- [ ] axe-core sem crítico (quando o frontend estiver pronto).

## 6. Operação
- [ ] Monitoramento e alertas ativos (Better Stack, Sentry, Grafana).
- [ ] Backup diário configurado.
- [ ] Restore testado.
- [ ] Runbook (`docs/RUNBOOK.md`) publicado.
- [ ] Jobs rodando (RetentionJob, SlaOverdueJob, ExpireOffersJob, AggregateDailyMetricsJob, CreateNextPartitionJob).
- [ ] Fila do Hangfire monitorada.
- [ ] Plano de rollback testado.

## 7. Comunicação
- [ ] Onboarding guiado (frontend).
- [ ] Central de ajuda (frontend).
- [ ] Plano de comunicação de lançamento.
- [ ] Suporte e SLA definidos.
- [ ] Materiais de marketing (landing, blog, LinkedIn).

## 8. Pós-lançamento (7 dias)
- [ ] Uptime ≥ 99,5%.
- [ ] Nenhum incidente crítico.
- [ ] NPS inicial coletado.
- [ ] Feedback dos design partners.
- [ ] Postmortem do lançamento.