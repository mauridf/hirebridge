using HireBridge.Domain.Common;
using HireBridge.Domain.Identity.Enums;

namespace HireBridge.Domain.Identity;

/// <summary>
/// Consentimento LGPD versionado. Alinhado a iam.consents (MODELAGEM_BANCO seção 5.1).
/// </summary>
public sealed class Consent : Entity
{
    public Guid UserId { get; private set; }
    public ConsentType Type { get; private set; }
    public string Version { get; private set; } = default!;
    public bool Granted { get; private set; }
    public string? Ip { get; private set; }
    public string? UserAgent { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private Consent() { }

    public static Consent Create(
        Guid userId,
        ConsentType type,
        string version,
        bool granted,
        string? ip,
        string? userAgent)
    {
        return new Consent
        {
            UserId = userId,
            Type = type,
            Version = version,
            Granted = granted,
            Ip = ip,
            UserAgent = userAgent
        };
    }
}
