using HireBridge.Domain.Common;

namespace HireBridge.Domain.Analytics;

/// <summary>
/// Evento de analytics. Alinhado a analytics.events (particionada por mês).
/// </summary>
public sealed class AnalyticsEvent : Entity
{
    public Guid? CompanyId { get; private set; }
    public Guid? UserId { get; private set; }
    public string? SessionId { get; private set; }
    public string EventName { get; private set; } = default!;
    public string? EntityType { get; private set; }
    public Guid? EntityId { get; private set; }
    public string PropertiesJson { get; private set; } = "{}";
    public DateTime OccurredAt { get; private set; } = DateTime.UtcNow;
    public string? IpHash { get; private set; }
    public string? UserAgentHash { get; private set; }

    private AnalyticsEvent() { }

    public static AnalyticsEvent Create(
        Guid? companyId, Guid? userId, string eventName, string? entityType, Guid? entityId,
        string propertiesJson, string? ipHash = null, string? userAgentHash = null)
    {
        return new AnalyticsEvent
        {
            CompanyId = companyId,
            UserId = userId,
            EventName = eventName,
            EntityType = entityType,
            EntityId = entityId,
            PropertiesJson = string.IsNullOrWhiteSpace(propertiesJson) ? "{}" : propertiesJson,
            OccurredAt = DateTime.UtcNow,
            IpHash = ipHash,
            UserAgentHash = userAgentHash
        };
    }
}
