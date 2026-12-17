# Executa o seed idempotente (planos, skills, feature flags, SuperAdmin).
# Uso: .\scripts\seed.ps1
$ErrorActionPreference = "Stop"

Write-Host "==> Executando seed..." -ForegroundColor Cyan

dotnet run --project src/HireBridge.Api -- --seed

Write-Host "==> Seed concluído." -ForegroundColor Green