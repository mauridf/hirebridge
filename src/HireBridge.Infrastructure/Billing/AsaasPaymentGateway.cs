using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using HireBridge.Application.Billing.Abstractions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HireBridge.Infrastructure.Billing;

public sealed class AsaasPaymentGateway(HttpClient http, IConfiguration config, ILogger<AsaasPaymentGateway> logger) : IPaymentGateway
{
    private readonly string _baseUrl = (config["Asaas:BaseUrl"] ?? "https://api-sandbox.asaas.com").TrimEnd('/');
    private readonly string? _apiKey = config["Asaas:ApiKey"];
    private readonly string? _webhookSecret = config["Asaas:WebhookSecret"];

    public async Task<CheckoutResult> CreateCheckoutAsync(CheckoutRequest request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_apiKey))
            throw new InvalidOperationException("Asaas API key não configurada.");

        var payload = new
        {
            name = request.CustomerName,
            email = request.CustomerEmail,
            externalReference = request.SubscriptionId.ToString(),
            billingType = request.PaymentMethod.ToUpperInvariant(),
            value = request.AmountCents > 0 ? request.AmountCents / 100m : 299.00m,
            cycle = request.BillingCycle.ToUpperInvariant(),
            description = $"HireBridge {request.PlanCode}"
        };
        using var req = new HttpRequestMessage(HttpMethod.Post, $"{_baseUrl}/v3/subscriptions")
        {
            Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
        };
        req.Headers.Add("access_token", _apiKey);
        var res = await http.SendAsync(req, ct);
        if (!res.IsSuccessStatusCode)
        {
            var body = await res.Content.ReadAsStringAsync(ct);
            logger.LogWarning("Asaas checkout falhou: {Status} {Body}", res.StatusCode, body);
            throw new HttpRequestException($"Asaas {res.StatusCode}");
        }
        using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync(ct));
        var id = doc.RootElement.GetProperty("id").GetString() ?? "";
        var url = doc.RootElement.TryGetProperty("paymentLink", out var link) ? link.GetString() ?? "" : "";
        return new CheckoutResult(url, id);
    }

    public Task<bool> ValidateWebhookAsync(string payload, string? signatureHeader, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(_webhookSecret)) return Task.FromResult(true); // dev
        if (string.IsNullOrWhiteSpace(signatureHeader)) return Task.FromResult(false);
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(_webhookSecret));
        var expected = Convert.ToHexString(hmac.ComputeHash(Encoding.UTF8.GetBytes(payload))).ToLowerInvariant();
        return Task.FromResult(string.Equals(expected, signatureHeader.Trim().ToLowerInvariant(), StringComparison.Ordinal));
    }
}
