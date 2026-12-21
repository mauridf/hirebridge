namespace HireBridge.Application.Analytics.Abstractions;

public interface IAnalyticsEventService
{
    Task TrackAsync(Guid? companyId, Guid? userId, string eventName, string? entityType = null,
        Guid? entityId = null, object? properties = null, CancellationToken ct = default);
}
