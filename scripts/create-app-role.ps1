# Cria o usuário hb_app (role da aplicação) no Postgres local,
# para que o RLS seja efetivo (superuser bypassa RLS).
$ErrorActionPreference = "Stop"

$sql = @"
DO \$\$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hb_app') THEN
        CREATE ROLE hb_app LOGIN PASSWORD 'hb_app_dev_password';
    END IF;
END
\$\$;
"@

$sql | docker exec -i hirebridge-postgres psql -U hirebridge -d hirebridge

Write-Host "==> Role hb_app criada (login: hb_app / hb_app_dev_password)." -ForegroundColor Green
Write-Host "    Use esta role na connection string para testar RLS:" -ForegroundColor Gray
Write-Host "    Host=localhost;Port=5432;Database=hirebridge;Username=hb_app;Password=hb_app_dev_password" -ForegroundColor Gray