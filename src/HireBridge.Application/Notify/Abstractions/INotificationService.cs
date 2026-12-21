namespace HireBridge.Application.Notify.Abstractions;

public interface INotificationService
{
    Task NotifyAsync(NotificationRequest request, CancellationToken ct = default);
}

public sealed record NotificationRequest(
    Guid UserId,
    string Type,
    string Title,
    string Body,
    string? ActionUrl = null,
    string? DataJson = null,
    string? EmailTo = null,
    EmailTemplateMessage? Email = null);

public sealed record EmailTemplateMessage(string Subject, string HtmlBody, string TextBody, string Template);
