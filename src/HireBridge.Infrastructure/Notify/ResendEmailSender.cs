using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using HireBridge.Application.Notify.Abstractions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HireBridge.Infrastructure.Notify;

/// <summary>
/// Envia e-mail via Resend. Se a chave não estiver configurada, usa modo dev (loga e retorna sucesso).
/// </summary>
public sealed class ResendEmailSender(HttpClient http, IConfiguration config, ILogger<ResendEmailSender> logger) : IEmailSender
{
    private readonly string? _apiKey = config["Email:ApiKey"];
    private readonly string _from = config["Email:From"] ?? "HireBridge <nao-responda@hirebridge.local>";

    public async Task<EmailSendResult> SendAsync(EmailMessage message, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_apiKey))
        {
            logger.LogInformation("[DEV] E-mail para {To}: {Subject}", message.To, message.Subject);
            return new EmailSendResult(true, "dev", null);
        }

        try
        {
            var payload = new { from = _from, to = new[] { message.To }, subject = message.Subject, html = message.HtmlBody, text = message.TextBody };
            using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails")
            {
                Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
            };
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _apiKey);

            var res = await http.SendAsync(req, ct);
            if (!res.IsSuccessStatusCode)
            {
                var body = await res.Content.ReadAsStringAsync(ct);
                logger.LogWarning("Resend falhou: {Status} {Body}", res.StatusCode, body);
                return new EmailSendResult(false, null, $"Resend {res.StatusCode}");
            }

            using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync(ct));
            var id = doc.RootElement.TryGetProperty("id", out var p) ? p.GetString() : null;
            return new EmailSendResult(true, id, null);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Erro ao enviar e-mail.");
            return new EmailSendResult(false, null, ex.Message);
        }
    }
}
