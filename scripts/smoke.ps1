# Smoke test pós-deploy: verifica health, OpenAPI, landing e endpoints públicos.
param(
    [string]$ApiUrl = "http://localhost:5295",
    [string]$WebUrl = "http://localhost:3000"
)

$ErrorActionPreference = "Stop"
$failed = 0

function Test-Endpoint {
    param([string]$Name, [string]$Url, [int]$ExpectedStatus = 200)
    try {
        $res = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 10
        if ($res.StatusCode -eq $ExpectedStatus) {
            Write-Host "[OK] $Name ($($res.StatusCode))" -ForegroundColor Green
        } else {
            Write-Host "[FAIL] $Name (esperado $ExpectedStatus, recebido $($res.StatusCode))" -ForegroundColor Red
            $script:failed++
        }
    } catch {
        Write-Host "[FAIL] $Name ($($_.Exception.Message))" -ForegroundColor Red
        $script:failed++
    }
}

Write-Host "==> Smoke test HireBridge" -ForegroundColor Cyan

Test-Endpoint "API health/live" "$ApiUrl/health/live"
Test-Endpoint "API health/ready" "$ApiUrl/health/ready"
Test-Endpoint "OpenAPI" "$ApiUrl/openapi/v1.json"
Test-Endpoint "Scalar" "$ApiUrl/scalar/v1"
Test-Endpoint "Plans (público)" "$ApiUrl/api/v1/plans"
Test-Endpoint "Resume templates (público)" "$ApiUrl/api/v1/resumes/templates"
Test-Endpoint "Web home" "$WebUrl"
Test-Endpoint "Web /vagas" "$WebUrl/vagas"

if ($failed -gt 0) {
    Write-Host "==> Smoke test FALHOU ($failed falhas)." -ForegroundColor Red
    exit 1
}

Write-Host "==> Smoke test OK." -ForegroundColor Green