# Checklist de Segurança por Release

- [ ] AuthN/AuthZ testados (incluindo IDOR).
- [ ] RLS aplicada em tabelas novas.
- [ ] Sem segredo no código (`gitleaks` verde).
- [ ] Dependências atualizadas (`dotnet list package --vulnerable` verde).
- [ ] Headers de segurança (CSP, HSTS, X-Content-Type-Options).
- [ ] Rate limit em endpoints novos.
- [ ] Upload validado (MIME real, tamanho, antivírus).
- [ ] Logs sem PII.
- [ ] Auditoria de ações sensíveis (SuperAdmin, impersonation).
- [ ] Consentimento e retenção (LGPD).
- [ ] Backup e restore válidos.
- [ ] Feature flag e rollback.
- [ ] Pentest/DAST quando aplicável.
- [ ] `RetentionJob` rodando (E22).
- [ ] `SlaOverdueJob` rodando (E14).
- [ ] `ExpireOffersJob` rodando (E15).
- [ ] `AggregateDailyMetricsJob` rodando (E18).
- [ ] `CreateNextPartitionJob` rodando (E18).