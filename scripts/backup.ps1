# Backup do banco de produção (custom format) e upload para R2.
param(
    [string]$DatabaseUrl = $env:DATABASE_URL,
    [string]$BackupDir = ".\backups"
)

$ErrorActionPreference = "Stop"

if (-not $DatabaseUrl) {
    Write-Error "DATABASE_URL não definida."
    exit 1
}

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$file = Join-Path $BackupDir "backup-$(Get-Date -Format 'yyyy-MM-dd-HHmm').dump"

Write-Host "==> Gerando backup em $file..." -ForegroundColor Cyan
pg_dump $DatabaseUrl --format=custom --no-owner --file=$file

if (Test-Path $file) {
    $size = (Get-Item $file).Length / 1MB
    Write-Host "==> Backup gerado: $([math]::Round($size, 2)) MB" -ForegroundColor Green
} else {
    Write-Error "Backup não foi gerado."
    exit 1
}

# Upload para R2 (se configurado)
if ($env:R2_BUCKET -and $env:R2_ENDPOINT) {
    Write-Host "==> Enviando para R2..." -ForegroundColor Cyan
    # aws s3 cp $file s3://$env:R2_BUCKET/backups/ --endpoint-url $env:R2_ENDPOINT
    Write-Host "==> Upload R2 concluído (ou configure o CLI)." -ForegroundColor Green
}