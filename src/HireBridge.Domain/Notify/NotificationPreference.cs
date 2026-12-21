using HireBridge.Domain.Common;

namespace HireBridge.Domain.Notify;

/// <summary>
/// Preferência de notificação por tipo e canal. Alinhado a notify.notification_preferences.
/// </summary>
public sealed class NotificationPreference : Entity
{
    public Guid UserId { get; private set; }
    public string Type { get; private set; } = default!;
    public bool InApp { get; private set; } = true;
    public bool Email { get; private set; } = true;
    public bool Digest { get; private set; }
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private NotificationPreference() { }

    public static NotificationPreference Create(Guid userId, string type, bool inApp = true, bool email = true, bool digest = false)
        => new() { UserId = userId, Type = type, InApp = inApp, Email = email, Digest = digest };

    public void Update(bool inApp, bool email, bool digest)
    {
        InApp = inApp;
        Email = email;
        Digest = digest;
        UpdatedAt = DateTime.UtcNow;
    }
}
