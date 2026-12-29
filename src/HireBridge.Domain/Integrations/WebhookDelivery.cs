using HireBridge.Domain.Common;

namespace HireBridge.Domain.Integrations;

/// <summary>
/// Registro de entrega (tentativa) de um webhook.
/// </summary>
public sealed class WebhookDelivery : Entity
{
    public Guid CompanyId { get; private set; }
    public Guid WebhookId { get; private set; }
    public string Event { get; private set; } = default!;
    public string Destination { get; private set; } = default!;
    public int HttpStatus { get; private set; }
    public int LatencyMs { get; private set; }
    public bool Success { get; private set; }
    public string? PayloadJson { get; private set; }
    public DateTime DeliveredAt { get; private set; } = DateTime.UtcNow;

    private WebhookDelivery() { }

    public static WebhookDelivery Create(Guid companyId, Guid webhookId, string eventName, string destination,
        int httpStatus, int latencyMs, string? payloadJson, bool success)
        => new()
        {
            CompanyId = companyId,
            WebhookId = webhookId,
            Event = eventName,
            Destination = destination,
            HttpStatus = httpStatus,
            LatencyMs = latencyMs,
            PayloadJson = payloadJson,
            Success = success
        };
}
