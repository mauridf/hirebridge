using HireBridge.Domain.Common;
using HireBridge.Domain.Notify.Enums;

namespace HireBridge.Domain.Notify;

/// <summary>
/// Notificação in-app. Alinhado a notify.notifications.
/// </summary>
public sealed class Notification : Entity
{
    public Guid UserId { get; private set; }
    public string Type { get; private set; } = default!;
    public string Title { get; private set; } = default!;
    public string Body { get; private set; } = default!;
    public string? ActionUrl { get; private set; }
    public string? DataJson { get; private set; }
    public NotificationChannel Channel { get; private set; } = NotificationChannel.InApp;
    public DateTime? ReadAt { get; private set; }
    public DateTime? SentAt { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private Notification() { }

    public static Notification Create(Guid userId, string type, string title, string body,
        string? actionUrl = null, string? dataJson = null, NotificationChannel channel = NotificationChannel.InApp)
    {
        return new Notification
        {
            UserId = userId,
            Type = type,
            Title = title.Trim(),
            Body = body.Trim(),
            ActionUrl = actionUrl,
            DataJson = dataJson,
            Channel = channel,
            SentAt = channel == NotificationChannel.InApp ? DateTime.UtcNow : null
        };
    }

    public void MarkRead()
    {
        if (ReadAt is null) ReadAt = DateTime.UtcNow;
    }
}
