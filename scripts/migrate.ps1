# Aplica as migrations do EF Core no banco local.
# Uso: .\scripts\migrate.ps1
$ErrorActionPreference = "Stop"

Write-Host "==> Aplicando migrations..." -ForegroundColor Cyan

dotnet ef database update `
    --project src/HireBridge.Infrastructure `
    --startup-project src/HireBridge.Api `
    --context HireBridgeDbContext

Write-Host "==> Migrations aplicadas." -ForegroundColor Green