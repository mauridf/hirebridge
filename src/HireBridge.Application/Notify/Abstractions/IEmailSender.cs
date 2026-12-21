namespace HireBridge.Application.Notify.Abstractions;

public interface IEmailSender
{
    Task<EmailSendResult> SendAsync(EmailMessage message, CancellationToken ct = default);
}

public sealed record EmailMessage(string To, string Subject, string HtmlBody, string? TextBody = null, string? Template = null, Guid? UserId = null);

public sealed record EmailSendResult(bool Success, string? ProviderId, string? Error);
