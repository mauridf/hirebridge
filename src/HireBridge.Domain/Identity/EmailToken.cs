using HireBridge.Domain.Common;

namespace HireBridge.Domain.Identity;

public enum EmailTokenKind
{
    VerifyEmail = 0,
    ResetPassword = 1,
    ChangeEmail = 2
}

/// <summary>
/// Token de uso único para verificação de e-mail / reset de senha.
/// Alinhado a iam.email_tokens (MODELAGEM_BANCO seção 5.1).
/// </summary>
public sealed class EmailToken : Entity
{
    public Guid UserId { get; private set; }
    public EmailTokenKind Kind { get; private set; }
    public string TokenHash { get; private set; } = default!;
    public DateTime ExpiresAt { get; private set; }
    public DateTime? UsedAt { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private EmailToken() { }

    public static EmailToken Create(Guid userId, EmailTokenKind kind, string tokenHash, DateTime expiresAt)
    {
        return new EmailToken
        {
            UserId = userId,
            Kind = kind,
            TokenHash = tokenHash,
            ExpiresAt = expiresAt
        };
    }

    public bool IsValid() => UsedAt is null && ExpiresAt > DateTime.UtcNow;

    public void MarkUsed()
    {
        UsedAt = DateTime.UtcNow;
    }
}
