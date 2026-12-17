# Para a infra local. Use -Volumes para apagar os dados.
param(
    [switch]$Volumes
)

$ErrorActionPreference = "Stop"

Write-Host "==> Parando infra HireBridge..." -ForegroundColor Cyan

if ($Volumes) {
    Write-Host "==> ATENÇÃO: removendo volumes (todos os dados serão apagados)." -ForegroundColor Red
    docker compose -f infra/docker-compose.yml down -v
} else {
    docker compose -f infra/docker-compose.yml down
}

Write-Host "==> Infra parada." -ForegroundColor Green