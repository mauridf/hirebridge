# CI/CD — Secrets e configuração

## GitHub Actions (Settings → Secrets and variables → Actions)

| Secret | Uso | Onde obter |
|---|---|---|
| `PRODUCTION_DATABASE_URL` | Job `migrate` (connection string do Postgres de produção) | Render → hirebridge-db → Connections → External Database URL |
| `RENDER_API_DEPLOY_HOOK` | Job `deploy-api` | Render → hirebridge-api → Settings → Deploy Hook |
| `RENDER_WORKER_DEPLOY_HOOK` | Job `deploy-worker` | Render → hirebridge-worker → Settings → Deploy Hook |
| `RENDER_WEB_DEPLOY_HOOK` | Job `deploy-web` | Render → hirebridge-web → Settings → Deploy Hook |
| `PRODUCTION_API_URL` | Job `smoke` | Ex.: `https://api.hirebridge.com.br` |
| `PRODUCTION_WEB_URL` | Job `smoke` | Ex.: `https://hirebridge.com.br` |

## Render (painel → cada serviço → Environment)

Variáveis marcadas com `sync: false` no `render.yaml` precisam ser preenchidas manualmente:

### hirebridge-api
- `Jwt__Issuer`, `Jwt__Audience`, `Jwt__PrivateKeyBase64`, `Jwt__PublicKeyBase64`
- `Security__MfaKey`, `Security__WebhookKey`, `Security__DataProtectionKey`
- `App__WebBaseUrl`, `App__ApiBaseUrl`, `App__AllowedOrigins`
- `Storage__Endpoint`, `Storage__Bucket`, `Storage__AccessKey`, `Storage__SecretKey`, `Storage__PublicBaseUrl`
- `Email__ApiKey`, `Email__From`
- `Ai__OpenAiApiKey`, `Ai__GroqApiKey`
- `Asaas__ApiKey`, `Asaas__WebhookSecret`
- `Sentry__Dsn`

### hirebridge-worker
- `Email__ApiKey`, `Email__From`
- `Ai__OpenAiApiKey`, `Ai__GroqApiKey`
- `Storage__Endpoint`, `Storage__Bucket`, `Storage__AccessKey`, `Storage__SecretKey`
- `Sentry__Dsn`

### hirebridge-web
- `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_URL`, `API_INTERNAL_URL`
- `SESSION_SECRET`, `NEXT_PUBLIC_SENTRY_DSN`

## Ordem do deploy

1. `migrate` roda `dotnet ef database update` com `PRODUCTION_DATABASE_URL`.
2. `deploy-api`, `deploy-worker`, `deploy-web` acionam os hooks do Render.
3. `smoke` aguarda `/health/live` e `/health/ready` e verifica a Web.

Se a migration falhar, os deploys não rodam (o job `migrate` bloqueia).