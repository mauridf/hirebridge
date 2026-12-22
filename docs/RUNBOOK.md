# Runbook — HireBridge

**Versão:** 1.0.0 · **Público:** engenharia e operações.

---

## 1. Visão geral

| Serviço | Onde | Health check |
|---|---|---|
| `hirebridge-api` | Render (Docker) | `GET /health/ready` |
| `hirebridge-worker` | Render (Worker) | (sem HTTP; logs) |
| `hirebridge-web` | Render (Node) | `GET /` |
| `hirebridge-db` | Render PostgreSQL | interno |
| R2 | Cloudflare | — |
| Resend | externo | — |
| Asaas | externo | — |
| OpenAI/Groq | externo | — |

---

## 2. Deploy

### 2.1 Pré-requisitos
- Push na `main` (o workflow `deploy.yml` roda).
- Secrets configurados no GitHub: `PRODUCTION_DATABASE_URL`, `RENDER_*_DEPLOY_HOOK`, `PRODUCTION_API_URL`, `PRODUCTION_WEB_URL`.
- Variáveis de ambiente configuradas no Render (ver `docs/CI_CD_SECRETS.md`).

### 2.2 Fluxo automático
1. `ci.yml` roda em PR/push: build, testes, coverage gate, gitleaks, SCA.
2. `deploy.yml` roda na `main`:
   - `migrate`: `dotnet ef database update` com `PRODUCTION_DATABASE_URL`.
   - `deploy-api`, `deploy-worker`, `deploy-web`: acionam os deploy hooks do Render.
   - `smoke`: aguarda `/health/ready` e verifica a Web.
3. Se a migration falhar, os deploys não rodam.

### 2.3 Deploy manual (emergência)
```powershell
# 1. Aplicar migrations manualmente
$env:ConnectionStrings__Default = $env:PRODUCTION_DATABASE_URL
dotnet ef database update --project src\HireBridge.Infrastructure --startup-project src\HireBridge.Api --context HireBridgeDbContext

# 2. Acionar deploy hooks
curl -X POST $env:RENDER_API_DEPLOY_HOOK
curl -X POST $env:RENDER_WORKER_DEPLOY_HOOK
curl -X POST $env:RENDER_WEB_DEPLOY_HOOK

# 3. Smoke test
curl -f $env:PRODUCTION_API_URL/health/ready
curl -f $env:PRODUCTION_WEB_URL
```

---

## 3. Monitoramento

| Sinal | Ferramenta | Alerta |
|---|---|---|
| Uptime | Better Stack | 2 falhas consecutivas |
| Erros 5xx | Sentry | > 1% em 5 min |
| Latência | OpenTelemetry/Grafana | p95 > 1s em 10 min |
| Fila | Hangfire dashboard | > 100 ou atraso > 15 min |
| Banco | Render Metrics | CPU > 80% por 10 min |
| IA | Logs/custos | > 80% do orçamento |
| Pagamentos | Asaas webhook | Falha de entrega |
| Backup | Script | Falha |
| Certificado | Render/Caddy | < 14 dias |

---

## 4. Backup e restore

### 4.1 Backup
```powershell
pg_dump "$env:DATABASE_URL" --format=custom --no-owner --file="backup-$(Get-Date -Format 'yyyy-MM-dd').dump"
```

### 4.2 Restore
```powershell
pg_restore --clean --if-exists --no-owner --dbname="$env:DATABASE_URL" backup-2026-12-11.dump
```

### 4.3 Checklist de restore
- [ ] Banco restaurado.
- [ ] Migrations aplicadas.
- [ ] Storage acessível.
- [ ] Login funciona.
- [ ] Landing pública responde.
- [ ] Candidatura funciona.
- [ ] Jobs processando.
- [ ] E-mail enviando.

---

## 5. Rollback

### 5.1 Código
1. Identificar deploy problemático.
2. Acionar rollback no Render para o deploy anterior.
3. Validar health check.
4. Comunicar incidente.
5. Abrir postmortem.

### 5.2 Banco
- Migration compatível para trás evita rollback destrutivo.
- Se necessário, restaurar backup e reaplicar.
- Nunca rodar down em produção sem backup.
- Feature flag desliga a funcionalidade antes do rollback.

---

## 6. Runbook rápido

| Sintoma | Ação |
|---|---|
| API 500 | Ver Sentry, logs, health; rollback se deploy recente |
| Login falhando | Verificar chave JWT, relógio, banco |
| Landing fora | Verificar web, ISR, CDN, API pública |
| Candidatura falhando | Verificar banco, limites, fila, e-mail |
| IA indisponível | Verificar provedor, fallback, quota |
| Pagamento não confirma | Verificar webhook Asaas, idempotência, logs |
| E-mail não chega | Verificar Resend, SPF/DKIM/DMARC, bounce |
| Fila travada | Reiniciar worker, ver dead-letter |
| Banco lento | Ver queries lentas, índices, conexões |
| Ataque/DDoS | Ativar rate limit, bloquear IP, WAF |

---

## 7. Contatos

- **Incidente:** incidentes@hirebridge.com.br
- **Privacidade/DPO:** privacidade@hirebridge.com.br
- **Suporte:** suporte@hirebridge.com.br
