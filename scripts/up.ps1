# Sobe a infraestrutura local do HireBridge.
$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$composeFile = Join-Path $projectRoot "infra/docker-compose.yml"

Write-Host "==> Subindo infra HireBridge..." -ForegroundColor Cyan

docker compose -f $composeFile up -d

if ($LASTEXITCODE -ne 0) {
    throw "Falha ao subir a infraestrutura Docker Compose."
}

Write-Host "==> Aguardando PostgreSQL ficar pronto..." -ForegroundColor Yellow

$maxAttempts = 30
$status = ""

for ($attempt = 1; $attempt -le $maxAttempts; $attempt++) {

    $status = docker inspect --format '{{.State.Health.Status}}' hirebridge-postgres 2>$null

    if ($LASTEXITCODE -ne 0) {
        throw "Nao foi possivel consultar o container hirebridge-postgres."
    }

    if ($status -eq "healthy") {
        break
    }

    Write-Host "    Tentativa $attempt/$maxAttempts - Status: $status" -ForegroundColor Gray

    Start-Sleep -Seconds 2
}

if ($status -ne "healthy") {
    docker logs --tail 50 hirebridge-postgres
    throw "PostgreSQL nao ficou saudavel em $($maxAttempts * 2)s."
}

Write-Host ""
Write-Host "==> PostgreSQL pronto." -ForegroundColor Green

docker compose -f $composeFile ps -a

Write-Host ""
Write-Host "==> Enderecos da infraestrutura:" -ForegroundColor Cyan
Write-Host "    PostgreSQL : localhost:5432" -ForegroundColor Gray
Write-Host "    S3 API     : http://localhost:9000" -ForegroundColor Gray
Write-Host "    S3 Console : http://localhost:9001" -ForegroundColor Gray
Write-Host "    Mailpit UI : http://localhost:8025" -ForegroundColor Gray