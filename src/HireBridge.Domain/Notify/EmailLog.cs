using HireBridge.Domain.Common;
using HireBridge.Domain.Notify.Enums;

namespace HireBridge.Domain.Notify;

public sealed class EmailLog : Entity
{
    public Guid? UserId { get; private set; }
    public string ToEmail { get; private set; } = default!;
    public string Template { get; private set; } = default!;
    public string Subject { get; private set; } = default!;
    public string? Provider { get; private set; }
    public string? ProviderId { get; private set; }
    public EmailStatus Status { get; private set; } = EmailStatus.Queued;
    public string? Error { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private EmailLog() { }

    public static EmailLog Create(Guid? userId, string toEmail, string template, string subject)
        => new() { UserId = userId, ToEmail = toEmail, Template = template, Subject = subject };

    public void MarkSent(string provider, string? providerId)
    {
        Status = EmailStatus.Sent;
        Provider = provider;
        ProviderId = providerId;
    }

    public void MarkFailed(string error)
    {
        Status = EmailStatus.Failed;
        Error = error;
    }
}
