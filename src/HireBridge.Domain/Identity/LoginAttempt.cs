using HireBridge.Domain.Common;

namespace HireBridge.Domain.Identity;

/// <summary>
/// Registro de tentativa de login (auditoria + rate limit). Alinhado a iam.login_attempts.
/// </summary>
public sealed class LoginAttempt : Entity
{
    public string Email { get; private set; } = default!;
    public string? Ip { get; private set; }
    public bool Success { get; private set; }
    public string? Reason { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private LoginAttempt() { }

    public static LoginAttempt Create(string email, string? ip, bool success, string? reason)
    {
        return new LoginAttempt
        {
            Email = email.Trim().ToLowerInvariant(),
            Ip = ip,
            Success = success,
            Reason = reason
        };
    }
}
