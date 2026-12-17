# Deploy e Operação — HireBridge

**Versão:** 1.0.0 · **Status:** Approved · **Data:** 2026-12-11
**Público:** engenharia e operações.

---

## 1. Objetivo

Documentar como rodar o HireBridge localmente, publicar em staging/produção, configurar variáveis, aplicar migrations, monitorar, fazer backup e reverter.

---

## 2. Pré-requisitos

| Ferramenta | Versão |
|---|---|
| .NET SDK | 10 |
| Node.js | 22 LTS |
| pnpm | 9+ |
| Docker Desktop | 4+ |
| PostgreSQL | 17 (via Docker) |
| Git | 2.40+ |
| Conta Render | — |
| Conta Cloudflare R2 | — |
| Conta Asaas | Sandbox para dev |
| Chave OpenAI | — |

---

## 3. Ambiente local

### 3.1 Estrutura

```text
hirebridge/
├── src/                  # .NET
├── web/                  # Next.js
├── tests/                # Unit, integration, e2e
├── infra/
│   ├── docker-compose.yml
│   ├── initdb/
│   └── caddy/
├── scripts/
├── docs/
└── .env.example
```

### 3.2 Subir a infra

```bash
docker compose -f infra/docker-compose.yml up -d
```

Serviços:

| Serviço | Porta | Uso |
|---|---|---|
| PostgreSQL | 5432 | Banco |
| MinIO | 9000/9001 | Arquivos |
| Mailpit | 8025 | E-mail local |
| (opcional) Redis | 6379 | Cache |

### 3.3 Banco

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS btree_gin;
```

```bash
dotnet ef database update \
  --project src/HireBridge.Infrastructure \
  --startup-project src/HireBridge.Api
```

Seed:

```bash
dotnet run --project src/HireBridge.Api -- --seed
```

### 3.4 API

```bash
dotnet run --project src/HireBridge.Api
# http://localhost:5295
# Scalar: http://localhost:5295/scalar/v1
```

### 3.5 Web

```bash
cd web
pnpm install
pnpm dev
# http://localhost:3000
```

### 3.6 Worker

```bash
dotnet run --project src/HireBridge.Worker
```

### 3.7 Testes

```bash
dotnet test
cd web && pnpm test
pnpm playwright test
```

### 3.8 Reset

```bash
docker compose -f infra/docker-compose.yml down -v
docker compose -f infra/docker-compose.yml up -d
dotnet ef database update -p src/HireBridge.Infrastructure -s src/HireBridge.Api
```

---

## 4. Variáveis de ambiente

### 4.1 API

```env
ASPNETCORE_ENVIRONMENT=Production
ASPNETCORE_URLS=http://+:8080

# Banco
ConnectionStrings__Default=Host=...;Port=5432;Database=hirebridge;Username=...;Password=...;SSL Mode=Require;

# JWT
Jwt__Issuer=https://api.hirebridge.com.br
Jwt__Audience=https://app.hirebridge.com.br
Jwt__PrivateKeyBase64=...
Jwt__PublicKeyBase64=...
Jwt__AccessTokenMinutes=15
Jwt__RefreshTokenDays=7

# Criptografia
Security__MfaKey=...
Security__WebhookKey=...
Security__DataProtectionKey=...

# URLs
App__WebBaseUrl=https://hirebridge.com.br
App__ApiBaseUrl=https://api.hirebridge.com.br
App__AllowedOrigins=https://hirebridge.com.br,https://app.hirebridge.com.br

# Storage
Storage__Provider=R2
Storage__Endpoint=https://....r2.cloudflarestorage.com
Storage__Bucket=hirebridge-prod
Storage__AccessKey=...
Storage__SecretKey=...
Storage__PublicBaseUrl=https://cdn.hirebridge.com.br

# E-mail
Email__Provider=Resend
Email__ApiKey=...
Email__From=HireBridge <nao-responda@hirebridge.com.br>

# IA
Ai__OpenAiApiKey=...
Ai__GroqApiKey=...
Ai__OllamaBaseUrl=http://localhost:11434
Ai__DefaultProvider=openai
Ai__MaxTokens=2000
Ai__TimeoutSeconds=30

# Asaas
Asaas__BaseUrl=https://api-sandbox.asaas.com
Asaas__ApiKey=...
Asaas__WebhookSecret=...

# Geo
Geo__NominatimBaseUrl=https://nominatim.openstreetmap.org
Geo__UserAgent=HireBridge/1.0 (contato@hirebridge.com.br)
Geo__ViaCepBaseUrl=https://viacep.com.br/ws

# Observabilidade
Sentry__Dsn=...
Otel__Endpoint=...
Seq__Url=...

# Features
Features__AiEnabled=true
Features__BillingEnabled=true
Features__PublicProfiles=false
```

### 4.2 Web

```env
NEXT_PUBLIC_APP_URL=https://hirebridge.com.br
NEXT_PUBLIC_API_URL=https://api.hirebridge.com.br
API_INTERNAL_URL=http://hirebridge-api:8080
NEXT_PUBLIC_SENTRY_DSN=...
SESSION_SECRET=...
```

### 4.3 Worker

```env
ConnectionStrings__Default=...
Email__ApiKey=...
Ai__OpenAiApiKey=...
Storage__Endpoint=...
Sentry__Dsn=...
```

> **Regra:** nenhum segredo no repositório. Usar secrets do Render/GitHub. Rotação anual e em incidente.

---

## 5. Produção (Render — MVP)

### 5.1 Topologia

```text
GitHub
  └── GitHub Actions
        ├── build/test
        └── deploy hook
              ├── hirebridge-web   (Next.js)
              ├── hirebridge-api   (.NET)
              ├── hirebridge-worker (.NET)
              ├── PostgreSQL 17
              ├── Cloudflare R2
              ├── Resend
              ├── OpenAI
              └── Asaas
```

### 5.2 Serviços

| Serviço | Tipo | Instância | Observação |
|---|---|---|---|
| `hirebridge-web` | Web Service (Node) | Starter | SSR |
| `hirebridge-api` | Web Service (Docker) | Starter | Health `/health/ready` |
| `hirebridge-worker` | Background Worker | Starter | Sem porta |
| `hirebridge-db` | PostgreSQL | Basic | Backup diário |
| R2 | Object Storage | — | Bucket privado |
| Redis | Key Value | — | Opcional no MVP |

### 5.3 Dockerfile da API

```dockerfile
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY . .
RUN dotnet restore src/HireBridge.Api/HireBridge.Api.csproj
RUN dotnet publish src/HireBridge.Api/HireBridge.Api.csproj -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
USER app
EXPOSE 8080
ENTRYPOINT ["dotnet", "HireBridge.Api.dll"]
```

### 5.4 Dockerfile do Worker

```dockerfile
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish src/HireBridge.Worker/HireBridge.Worker.csproj -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
USER app
ENTRYPOINT ["dotnet", "HireBridge.Worker.dll"]
```

### 5.5 Configuração

- Health check: `/health/ready`.
- Auto-deploy apenas na `main`.
- Migrations no release command:

```bash
dotnet ef database update -p src/HireBridge.Infrastructure -s src/HireBridge.Api
```

- Variáveis sensíveis como secrets.
- Domínio customizado com TLS.
- `PORT` injetado pelo Render.

---

## 6. Alternativa: VPS com Docker Compose

```yaml
services:
  caddy:
    image: caddy:2
    ports: ["80:80", "443:443"]
    volumes: ["./Caddyfile:/etc/caddy/Caddyfile", "caddy_data:/data"]
  web:
    build: ./web
    environment: [NODE_ENV=production]
  api:
    build: ./src
    env_file: .env
  worker:
    build: ./src
    command: ["dotnet", "HireBridge.Worker.dll"]
    env_file: .env
  db:
    image: postgres:17
    volumes: ["pgdata:/var/lib/postgresql/data"]
    environment: [POSTGRES_DB=hirebridge, POSTGRES_USER=hirebridge, POSTGRES_PASSWORD=...]
  minio:
    image: minio/minio
    command: server /data --console-address ":9001"
    volumes: ["minio:/data"]
```

Caddyfile:

```text
hirebridge.com.br {
  reverse_proxy web:3000
}
api.hirebridge.com.br {
  reverse_proxy api:8080
}
```

- TLS automático.
- Backup do volume `pgdata` para R2.
- Firewall apenas 80/443.
- Fail2ban e atualização automática.

---

## 7. CI/CD (GitHub Actions)

```yaml
name: deploy
on:
  push:
    branches: [main]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-dotnet@v4
        with: { dotnet-version: '10.0.x' }
      - run: dotnet test --configuration Release
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: pnpm, cache-dependency-path: web/pnpm-lock.yaml }
      - run: pnpm install --frozen-lockfile
        working-directory: web
      - run: pnpm lint && pnpm typecheck && pnpm test
        working-directory: web
  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - run: curl -X POST "$RENDER_DEPLOY_HOOK"
        env: { RENDER_DEPLOY_HOOK: ${{ secrets.RENDER_DEPLOY_HOOK }} }
  smoke:
    needs: deploy
    runs-on: ubuntu-latest
    steps:
      - run: curl -f https://api.hirebridge.com.br/health/ready
      - run: curl -f https://hirebridge.com.br
```

### 7.1 Gates

- Testes verdes.
- Lint e typecheck.
- Build de imagens.
- Migration aplicada.
- Smoke test.
- Rollback em falha.

---

## 8. Migrations

### 8.1 Regras

- Sempre compatíveis para trás.
- Expand → migrate → contract.
- Nunca dropar coluna no mesmo deploy.
- Testar em staging com cópia anonimizada.
- Backup antes de migration destrutiva.
- Script idempotente.

### 8.2 Comandos

```bash
dotnet ef migrations add Name \
  -p src/HireBridge.Infrastructure \
  -s src/HireBridge.Api

dotnet ef database update \
  -p src/HireBridge.Infrastructure \
  -s src/HireBridge.Api

dotnet ef migrations script \
  -p src/HireBridge.Infrastructure \
  -s src/HireBridge.Api \
  -o migrations.sql
```

---

## 9. Backup e recuperação

### 9.1 Política

| Item | MVP | Scale |
|---|---|---|
| Backup full | Diário | Diário |
| WAL archiving | Não | Sim |
| Retenção | 30 dias | 30 dias |
| RPO | 24h | 1h |
| RTO | 4h | 1h |
| Teste de restore | Trimestral | Mensal |

### 9.2 Backup

```bash
pg_dump "$DATABASE_URL" \
  --format=custom \
  --no-owner \
  --file=backup-$(date +%F).dump
```

Upload para R2 com criptografia.

### 9.3 Restore

```bash
pg_restore --clean --if-exists --no-owner \
  --dbname="$DATABASE_URL" backup-2026-12-11.dump
```

### 9.4 Checklist de restore

- [ ] Banco restaurado.
- [ ] Migrations aplicadas.
- [ ] Storage acessível.
- [ ] Login funciona.
- [ ] Landing pública responde.
- [ ] Candidatura funciona.
- [ ] Jobs processando.
- [ ] E-mail enviando.

---

## 10. Monitoramento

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
| Certificado | Caddy/Render | < 14 dias |

### 10.1 Dashboards

- Visão geral (uptime, latência, erros).
- Negócio (MRR, cadastros, candidaturas).
- IA (runs, custo, falhas).
- Infra (CPU, memória, conexões).

---

## 11. Rollback

### 11.1 Código

1. Identificar deploy problemático.
2. Acionar rollback no Render para o deploy anterior.
3. Validar health check.
4. Comunicar incidente.
5. Abrir postmortem.

### 11.2 Banco

- Migration compatível para trás evita rollback destrutivo.
- Se necessário, restaurar backup e reaplicar.
- Nunca rodar `down` em produção sem backup.
- Feature flag desliga a funcionalidade antes do rollback.

### 11.3 Checklist

- [ ] Feature flag desativada.
- [ ] Deploy anterior ativo.
- [ ] Health check verde.
- [ ] Dados íntegros.
- [ ] Comunicação enviada.
- [ ] Causa registrada.

---

## 12. Runbook rápido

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

## 13. Checklist de go-live

- [ ] Domínios e TLS.
- [ ] SPF, DKIM e DMARC.
- [ ] Variáveis de produção.
- [ ] Migrations aplicadas.
- [ ] Seeds (planos, skills, flags).
- [ ] SuperAdmin criado com MFA.
- [ ] Asaas em produção + webhook.
- [ ] R2 com CORS correto.
- [ ] Backup e restore testados.
- [ ] Monitoramento e alertas.
- [ ] Sentry e logs.
- [ ] LGPD (política, DPO, canal).
- [ ] Termos e privacidade publicados.
- [ ] E2E verdes.
- [ ] Pentest sem crítico.
- [ ] Suporte e SLA.
- [ ] Plano de comunicação.
- [ ] Rollback testado.

---

## 14. Custos estimados (MVP)

| Item | Custo/mês |
|---|---|
| Render (web + api + worker) | US$ 21–45 |
| PostgreSQL | US$ 7–20 |
| R2 | US$ 1–5 |
| Resend | US$ 0–20 |
| OpenAI | US$ 20–100 |
| Sentry/Grafana | US$ 0–25 |
| Domínio | ~US$ 1 |
| **Total** | **~US$ 50–215** |

> Valores de referência; revisar conforme uso.

---

## 15. Documentos relacionados

- [ARQUITETURA_HireBridge.md](ARQUITETURA_HireBridge.md)
- [SECURITY.md](SECURITY.md)
- [TEST_PLAN.md](TEST_PLAN.md)
- [PLANO_EXECUCAO_HireBridge.md](PLANO_EXECUCAO_HireBridge.md)
- [MASTER_SPECIFICATION_HireBridge.md](MASTER_SPECIFICATION_HireBridge.md)
