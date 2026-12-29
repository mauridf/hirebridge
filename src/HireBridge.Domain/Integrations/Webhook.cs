using HireBridge.Domain.Common;

namespace HireBridge.Domain.Integrations;

/// <summary>
/// Webhook de saída configurado pela empresa.
/// </summary>
public sealed class Webhook : Entity
{
    public Guid CompanyId { get; private set; }
    public string Url { get; private set; } = default!;
    public string EventsJson { get; private set; } = "[]";
    public string? Description { get; private set; }
    public string Secret { get; private set; } = default!;
    public string Status { get; private set; } = "active";
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime? LastDeliveryAt { get; private set; }
    public string? LastDeliveryStatus { get; private set; }

    private Webhook() { }

    public static Webhook Create(Guid companyId, string url, string eventsJson, string? description, string secret)
        => new()
        {
            CompanyId = companyId,
            Url = url.Trim(),
            EventsJson = string.IsNullOrWhiteSpace(eventsJson) ? "[]" : eventsJson,
            Description = description,
            Secret = secret,
            Status = "active"
        };

    public void Update(string? url, string? eventsJson, string? description, string? status)
    {
        if (!string.IsNullOrWhiteSpace(url)) Url = url.Trim();
        if (!string.IsNullOrWhiteSpace(eventsJson)) EventsJson = eventsJson;
        if (description is not null) Description = description;
        if (!string.IsNullOrWhiteSpace(status) && status is "active" or "paused" or "disabled")
            Status = status;
        UpdatedAt = DateTime.UtcNow;
    }

    public void RecordDelivery(bool success)
    {
        LastDeliveryAt = DateTime.UtcNow;
        LastDeliveryStatus = success ? "success" : "failed";
        UpdatedAt = DateTime.UtcNow;
    }
}
