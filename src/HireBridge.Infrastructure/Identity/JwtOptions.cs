namespace HireBridge.Infrastructure.Identity;

/// <summary>
/// Configuração de JWT (alinhada ao DEPLOY.md seção 4.1).
/// </summary>
public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Issuer { get; set; } = "http://localhost:5080";
    public string Audience { get; set; } = "http://localhost:3000";
    public string PrivateKeyBase64 { get; set; } = string.Empty;
    public string PublicKeyBase64 { get; set; } = string.Empty;
    public int AccessTokenMinutes { get; set; } = 15;
    public int RefreshTokenDays { get; set; } = 7;
}
