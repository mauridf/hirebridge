# Recria o banco do zero: apaga volumes, sobe de novo e reaplica initdb.
$ErrorActionPreference = "Stop"

Write-Host "==> Resetando banco de dados..." -ForegroundColor Yellow

docker compose -f infra/docker-compose.yml down -v
docker compose -f infra/docker-compose.yml up -d

Write-Host "==> Aguardando PostgreSQL..." -ForegroundColor Yellow
$maxAttempts = 30
$attempt = 0
do {
    $attempt++
    $status = docker inspect --format='{{.State.Health.Status}}' hirebridge-postgres 2>$null
    if ($status -eq 'healthy') { break }
    Start-Sleep -Seconds 2
} while ($attempt -lt $maxAttempts)

if ($status -ne 'healthy') {
    Write-Error "PostgreSQL não ficou saudável. Verifique: docker logs hirebridge-postgres"
    exit 1
}

Write-Host "==> Banco resetado e extensões/schemas aplicados." -ForegroundColor Green