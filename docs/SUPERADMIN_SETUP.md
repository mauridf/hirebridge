# Criar SuperAdmin em produção

1. Acesse o banco de produção via Render (psql ou DBeaver).
2. Gere o hash Argon2id da senha usando o `PasswordHasher` (ou via endpoint de dev):
   - Em dev: `POST /api/v1/auth/register/candidate` → copie o `password_hash` do banco.
   - Ou use o `PasswordHasher.Hash("SuaSenhaForte#2026")` em um script local.
3. Insira o SuperAdmin:
   ```sql
   INSERT INTO iam.users (id, email, password_hash, full_name, status, is_superadmin, email_verified_at, mfa_enabled)
   VALUES (gen_random_uuid(), 'mauricio@hirebridge.com.br', '<hash>', 'Mauricio', 'active', true, now(), false);
   ```
4. Faça login com o SuperAdmin e ative o MFA obrigatório (POST /auth/mfa/setup + POST /auth/mfa/enable).
5. Verifique que is_superadmin = true e mfa_enabled = true.