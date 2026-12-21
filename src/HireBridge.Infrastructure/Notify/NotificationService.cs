using HireBridge.Application.Notify.Abstractions;
using HireBridge.Domain.Notify;
using HireBridge.Infrastructure.Persistence;

namespace HireBridge.Infrastructure.Notify;

/// <summary>
/// Cria notificação in-app e, se o usuário tiver preferência de e-mail, envia via IEmailSender.
/// </summary>
public sealed class NotificationService(
    HireBridgeDbContext db,
    INotificationPreferenceRepository prefs,
    IEmailSender emailSender) : INotificationService
{
    public async Task NotifyAsync(NotificationRequest request, CancellationToken ct = default)
    {
        // Preferência (default: in-app true, email true)
        var pref = await prefs.GetAsync(request.UserId, request.Type, ct);
        var inApp = pref?.InApp ?? true;
        var email = pref?.Email ?? true;

        if (inApp)
        {
            var n = Notification.Create(request.UserId, request.Type, request.Title, request.Body, request.ActionUrl, request.DataJson);
            await db.Notifications.AddAsync(n, ct);
        }

        if (email && request.Email is not null && !string.IsNullOrWhiteSpace(request.EmailTo))
        {
            var log = EmailLog.Create(request.UserId, request.EmailTo, request.Email.Template, request.Email.Subject);
            await db.EmailLogs.AddAsync(log, ct);
            await db.SaveChangesAsync(ct);

            var result = await emailSender.SendAsync(new EmailMessage(request.EmailTo, request.Email.Subject, request.Email.HtmlBody, request.Email.TextBody, request.Email.Template, request.UserId), ct);
            if (result.Success) log.MarkSent("resend", result.ProviderId);
            else log.MarkFailed(result.Error ?? "unknown");
        }

        await db.SaveChangesAsync(ct);
    }
}
