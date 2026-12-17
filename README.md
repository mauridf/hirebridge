# HireBridge

Plataforma HRTech SaaS que conecta empresas e candidatos: landing page pública, ATS, currículo ATS, matching explicável e IA assistiva.

## Stack

- **Backend:** .NET 10, ASP.NET Core Minimal APIs, MediatR, FluentValidation, EF Core 10 + Dapper
- **Banco:** PostgreSQL 17 (+ pgvector, pg_trgm, citext, RLS)
- **Storage:** MinIO (local) / Cloudflare R2 (produção)
- **Jobs:** Hangfire + outbox transacional
- **IA:** OpenAI + Groq (fallback) + Ollama (local)
- **Frontend:** Next.js 16 (BFF)
- **Deploy:** Render (API + Worker + Web + PostgreSQL)

## Estrutura

```text
src/
├── HireBridge.Domain/          # Entidades, VOs, eventos, regras
├── HireBridge.Application/     # Casos de uso, DTOs, validators, portas
├── HireBridge.Infrastructure/  # EF Core, integrações, jobs, storage
├── HireBridge.Api/             # Endpoints, middlewares, DI
└── HireBridge.Worker/          # Jobs, outbox, e-mails, PDFs
tests/
├── HireBridge.UnitTests/
├── HireBridge.IntegrationTests/
└── HireBridge.ContractTests/
infra/                          # Docker Compose, initdb
scripts/                        # Utilitários
docs/                           # Documentação
web/                            # Next.js 16
```

## Pré-requisitos

- .NET SDK 10
- Docker Desktop
- Git 2.40+

## Como rodar (local)

```bash
# 1. Subir a infra (PostgreSQL, MinIO, Mailpit)
docker compose -f infra/docker-compose.yml up -d

# 2. Aplicar extensões e schemas
psql "$DATABASE_URL" -f infra/initdb/01-extensions.sql

# 3. Rodar a API
dotnet run --project src/HireBridge.Api
# http://localhost:5295

# 4. Rodar o Worker
dotnet run --project src/HireBridge.Worker

# 5. Testes
dotnet test
```

## Documentação

- [Especificação mestre](docs/MASTER_SPECIFICATION_HireBridge.md)
- [Arquitetura](docs/ARQUITETURA_HireBridge.md)
- [Modelagem de banco](docs/MODELAGEM_BANCO.md)
- [Referência da API](docs/API_REFERENCE.md)
- [Segurança e LGPD](docs/SECURITY.md)
- [Plano de testes](docs/TEST_PLAN.md)
- [Deploy e operação](docs/DEPLOY.md)
