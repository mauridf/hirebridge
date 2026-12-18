# Aplica o script de RLS no banco local (idempotente).
$ErrorActionPreference = "Stop"
Write-Host "==> Aplicando RLS..." -ForegroundColor Cyan

# Copia o script para dentro do container e executa
docker cp infra\initdb\03-rls.sql hirebridge-postgres:/tmp/03-rls.sql
if ($LASTEXITCODE -ne 0) { throw "Falha ao copiar 03-rls.sql para o container." }

docker exec -i hirebridge-postgres psql -U hirebridge -d hirebridge -v ON_ERROR_STOP=1 -f /tmp/03-rls.sql
if ($LASTEXITCODE -ne 0) { throw "Falha ao aplicar RLS." }

Write-Host "==> RLS aplicada." -ForegroundColor Green
