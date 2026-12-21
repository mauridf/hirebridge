using System.Text.Json;
using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Domain.Analytics;
using HireBridge.Infrastructure.Persistence;

namespace HireBridge.Infrastructure.Analytics;

public sealed class AnalyticsEventService(HireBridgeDbContext db) : IAnalyticsEventService
{
    public async Task TrackAsync(Guid? companyId, Guid? userId, string eventName, string? entityType = null,
        Guid? entityId = null, object? properties = null, CancellationToken ct = default)
    {
        var propsJson = properties is null ? "{}" : JsonSerializer.Serialize(properties);
        var ev = AnalyticsEvent.Create(companyId, userId, eventName, entityType, entityId, propsJson);
        await db.AnalyticsEvents.AddAsync(ev, ct);
        await db.SaveChangesAsync(ct);
    }
}
