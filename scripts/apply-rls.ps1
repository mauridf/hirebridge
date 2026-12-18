# Aplica o script de RLS no banco local (idempotente).
$ErrorActionPreference = "Stop"

Write-Host "==> Aplicando RLS..." -ForegroundColor Cyan

$sql = Get-Content -Path "infra\initdb\03-rls.sql" -Raw
$sql | docker exec -i hirebridge-postgres psql -U hirebridge -d hirebridge

Write-Host "==> RLS aplicada." -ForegroundColor Green