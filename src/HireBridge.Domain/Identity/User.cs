using HireBridge.Domain.Common;
using HireBridge.Domain.Identity.Enums;

namespace HireBridge.Domain.Identity;

/// <summary>
/// Identidade global (e-mail único). Alinhado a iam.users (MODELAGEM_BANCO seção 5.1).
/// </summary>
public sealed class User : AggregateRoot
{
    public string Email { get; private set; } = default!;
    public string PasswordHash { get; private set; } = default!;
    public string FullName { get; private set; } = default!;
    public string? PhoneE164 { get; private set; }
    public string? AvatarUrl { get; private set; }
    public string Locale { get; private set; } = "pt-BR";
    public string Timezone { get; private set; } = "America/Sao_Paulo";
    public UserStatus Status { get; private set; } = UserStatus.PendingVerification;
    public bool IsSuperAdmin { get; private set; }
    public DateTime? EmailVerifiedAt { get; private set; }
    public bool MfaEnabled { get; private set; }
    public string? MfaSecretEncrypted { get; private set; }
    public int FailedLoginCount { get; private set; }
    public DateTime? LockedUntil { get; private set; }
    public DateTime? LastLoginAt { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime? DeletedAt { get; private set; }

    private User() { }

    public static User CreateCandidate(string fullName, string email, string passwordHash, string? phoneE164)
    {
        return new User
        {
            FullName = fullName.Trim(),
            Email = email.Trim().ToLowerInvariant(),
            PasswordHash = passwordHash,
            PhoneE164 = phoneE164,
            Status = UserStatus.PendingVerification
        };
    }

    public static User CreateCompanyOwner(string fullName, string email, string passwordHash, string? phoneE164)
    {
        return new User
        {
            FullName = fullName.Trim(),
            Email = email.Trim().ToLowerInvariant(),
            PasswordHash = passwordHash,
            PhoneE164 = phoneE164,
            Status = UserStatus.PendingVerification
        };
    }

    public static User CreateSuperAdmin(string fullName, string email, string passwordHash)
    {
        return new User
        {
            FullName = fullName.Trim(),
            Email = email.Trim().ToLowerInvariant(),
            PasswordHash = passwordHash,
            Status = UserStatus.Active,
            EmailVerifiedAt = DateTime.UtcNow,
            IsSuperAdmin = true
        };
    }

    public void MarkEmailVerified()
    {
        EmailVerifiedAt = DateTime.UtcNow;
        if (Status == UserStatus.PendingVerification)
            Status = UserStatus.Active;
        UpdatedAt = DateTime.UtcNow;
    }

    public void RecordLoginSuccess()
    {
        LastLoginAt = DateTime.UtcNow;
        FailedLoginCount = 0;
        LockedUntil = null;
        UpdatedAt = DateTime.UtcNow;
    }

    public void RecordLoginFailure(int maxAttempts = 5)
    {
        FailedLoginCount++;
        UpdatedAt = DateTime.UtcNow;

        if (FailedLoginCount >= maxAttempts)
        {
            // Bloqueio progressivo (SECURITY.md seção 3.4)
            var lockMinutes = FailedLoginCount switch
            {
                < 10 => 1,
                < 20 => 15,
                _ => 60
            };
            LockedUntil = DateTime.UtcNow.AddMinutes(lockMinutes);
        }
    }

    public bool IsLockedOut() => LockedUntil.HasValue && LockedUntil.Value > DateTime.UtcNow;

    public void EnableMfa(string encryptedSecret)
    {
        MfaSecretEncrypted = encryptedSecret;
        MfaEnabled = true;
        UpdatedAt = DateTime.UtcNow;
    }

    public void DisableMfa()
    {
        MfaSecretEncrypted = null;
        MfaEnabled = false;
        UpdatedAt = DateTime.UtcNow;
    }

    public void UpdateProfile(string fullName, string? phoneE164, string? avatarUrl, string? timezone)
    {
        if (!string.IsNullOrWhiteSpace(fullName)) FullName = fullName.Trim();
        PhoneE164 = phoneE164;
        AvatarUrl = avatarUrl;
        if (!string.IsNullOrWhiteSpace(timezone)) Timezone = timezone;
        UpdatedAt = DateTime.UtcNow;
    }

    public void ChangePassword(string newPasswordHash)
    {
        PasswordHash = newPasswordHash;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Suspend()
    {
        Status = UserStatus.Suspended;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Activate()
    {
        Status = UserStatus.Active;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SoftDelete()
    {
        Status = UserStatus.Deleted;
        DeletedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Anonymize()
    {
        FullName = "Usuário anonimizado";
        Email = $"anon-{Id}@hirebridge.local";
        PhoneE164 = null;
        AvatarUrl = null;
        PasswordHash = "!";
        Status = UserStatus.Deleted;
        MfaEnabled = false;
        MfaSecretEncrypted = null;
        DeletedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }
}
