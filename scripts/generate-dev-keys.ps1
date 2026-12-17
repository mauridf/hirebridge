# Gera chaves de desenvolvimento para JWT (RS256), MFA e webhooks,
# e atualiza o .env local com os valores em Base64.
$ErrorActionPreference = "Stop"

Write-Host "==> Gerando chaves de desenvolvimento..." -ForegroundColor Cyan

# --- JWT RS256: gera um par RSA 2048 e exporta em Base64 (PKCS#8 privada, SPKI pública) ---
$rsa = [System.Security.Cryptography.RSA]::Create(2048)
$privatePkcs8 = $rsa.ExportPkcs8PrivateKey()
$publicSpki  = $rsa.ExportSubjectPublicKeyInfo()
$privateB64  = [Convert]::ToBase64String($privatePkcs8)
$publicB64   = [Convert]::ToBase64String($publicSpki)

# --- Chaves simétricas 256 bits (32 bytes) para MFA, webhook e DataProtection ---
function New-SymmetricKey {
    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()

    try {
        $rng.GetBytes($bytes)
        return [Convert]::ToBase64String($bytes)
    }
    finally {
        $rng.Dispose()
    }
}

$mfaKey   = New-SymmetricKey
$whKey    = New-SymmetricKey
$dpKey    = New-SymmetricKey

# --- Atualiza o .env ---
$envPath = ".env"
if (-not (Test-Path $envPath)) {
    Copy-Item .env.example $envPath
}

$content = Get-Content $envPath -Raw

function Set-EnvValue {
    param([string]$Content, [string]$Key, [string]$Value)
    $pattern = "(?m)^$([regex]::Escape($Key))=.*$"
    if ($Content -match $pattern) {
        return [regex]::Replace($Content, $pattern, "$Key=$Value")
    } else {
        return $Content.TrimEnd() + "`n$Key=$Value`n"
    }
}

$content = Set-EnvValue $content "Jwt__PrivateKeyBase64" $privateB64
$content = Set-EnvValue $content "Jwt__PublicKeyBase64"  $publicB64
$content = Set-EnvValue $content "Security__MfaKey"      $mfaKey
$content = Set-EnvValue $content "Security__WebhookKey"  $whKey
$content = Set-EnvValue $content "Security__DataProtectionKey" $dpKey

Set-Content -Path $envPath -Value $content -Encoding UTF8

Write-Host "==> Chaves geradas e .env atualizado." -ForegroundColor Green
Write-Host "    Jwt__PrivateKeyBase64 / Jwt__PublicKeyBase64" -ForegroundColor Gray
Write-Host "    Security__MfaKey / Security__WebhookKey / Security__DataProtectionKey" -ForegroundColor Gray
Write-Host "    NUNCA commite o .env." -ForegroundColor Red