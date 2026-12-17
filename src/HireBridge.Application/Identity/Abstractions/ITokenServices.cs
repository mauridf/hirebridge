namespace HireBridge.Application.Identity.Abstractions;

public interface IAccessTokenService
{
    string CreateAccessToken(
        Guid userId,
        string email,
        string? role,
        Guid? companyId,
        bool isSuperAdmin,
        Guid sessionId);
}

public interface IRefreshTokenService
{
    string Create();
    string Hash(string token);
}

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string storedHash);
}

public interface ITotpService
{
    string GenerateSecret();
    string GetQrCodeUri(string email, string secret);
    bool Verify(string secret, string code);
}

public interface ISecretProtector
{
    string Protect(string plaintext);
    string Unprotect(string protectedBase64);
}
