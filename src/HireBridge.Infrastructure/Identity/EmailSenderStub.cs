using HireBridge.Application.Identity.Abstractions;
using Microsoft.Extensions.Logging;

namespace HireBridge.Infrastructure.Identity;

/// <summary>
/// Stub de envio de e-mail para desenvolvimento (loga o token).
/// Será substituído por Resend/Mailpit na E07/E21.
/// </summary>
public sealed class EmailSenderStub(ILogger<EmailSenderStub> logger) : IEmailSender
{
    public Task SendVerificationEmailAsync(string toEmail, string fullName, string token, CancellationToken ct = default)
    {
        logger.LogInformation("[DEV] E-mail de verificação para {Email} ({Name}). Token: {Token}", toEmail, fullName, token);
        return Task.CompletedTask;
    }

    public Task SendPasswordResetEmailAsync(string toEmail, string fullName, string token, CancellationToken ct = default)
    {
        logger.LogInformation("[DEV] E-mail de reset de senha para {Email} ({Name}). Token: {Token}", toEmail, fullName, token);
        return Task.CompletedTask;
    }
}
