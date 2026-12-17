using HireBridge.Domain.Common;

namespace HireBridge.Domain.Identity;

/// <summary>
/// Sessão com refresh token rotativo. Alinhado a iam.sessions (MODELAGEM_BANCO seção 5.1).
/// </summary>
public sealed class Session : Entity
{
    public Guid UserId { get; private set; }
    public string RefreshTokenHash { get; private set; } = default!;
    public string? UserAgent { get; private set; }
    public string? Ip { get; private set; }
    public Guid? CompanyId { get; private set; }
    public DateTime ExpiresAt { get; private set; }
    public DateTime? RevokedAt { get; private set; }
    public DateTime? LastUsedAt { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private Session() { }

    public static Session Create(
        Guid userId,
        string refreshTokenHash,
        DateTime expiresAt,
        string? userAgent,
        string? ip,
        Guid? companyId = null)
    {
        return new Session
        {
            UserId = userId,
            RefreshTokenHash = refreshTokenHash,
            ExpiresAt = expiresAt,
            UserAgent = userAgent,
            Ip = ip,
            CompanyId = companyId
        };
    }

    public bool IsActive() => RevokedAt is null && ExpiresAt > DateTime.UtcNow;

    public void Touch()
    {
        LastUsedAt = DateTime.UtcNow;
    }

    public void Rotate(string newRefreshTokenHash, DateTime newExpiresAt)
    {
        RefreshTokenHash = newRefreshTokenHash;
        ExpiresAt = newExpiresAt;
        LastUsedAt = DateTime.UtcNow;
    }

    public void Revoke()
    {
        RevokedAt = DateTime.UtcNow;
    }
}
