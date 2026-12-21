using HireBridge.Domain.Common;

namespace HireBridge.Domain.Billing;

/// <summary>
/// Webhook recebido do provedor (Asaas). Idempotente por (provider, event_id).
/// </summary>
public sealed class PaymentEvent : Entity
{
    public string Provider { get; private set; } = default!;
    public string EventId { get; private set; } = default!;
    public string Type { get; private set; } = default!;
    public string PayloadJson { get; private set; } = "{}";
    public DateTime? ProcessedAt { get; private set; }
    public string? Error { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private PaymentEvent() { }

    public static PaymentEvent Create(string provider, string eventId, string type, string payloadJson)
        => new() { Provider = provider, EventId = eventId, Type = type, PayloadJson = payloadJson };

    public void MarkProcessed() { ProcessedAt = DateTime.UtcNow; }

    public void MarkError(string error) { Error = error; }
}
