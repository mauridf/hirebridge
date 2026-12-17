namespace HireBridge.Application.Identity.Abstractions;

public interface IEmailSender
{
    Task SendVerificationEmailAsync(string toEmail, string fullName, string token, CancellationToken ct = default);
    Task SendPasswordResetEmailAsync(string toEmail, string fullName, string token, CancellationToken ct = default);
}
