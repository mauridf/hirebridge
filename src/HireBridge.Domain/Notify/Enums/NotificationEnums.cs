namespace HireBridge.Domain.Notify.Enums;

public enum NotificationChannel
{
    InApp = 0,
    Email = 1,
    Push = 2
}

public enum EmailStatus
{
    Queued = 0,
    Sent = 1,
    Delivered = 2,
    Bounced = 3,
    Failed = 4
}
