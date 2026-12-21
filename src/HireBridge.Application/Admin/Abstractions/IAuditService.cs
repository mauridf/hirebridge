namespace HireBridge.Application.Admin.Abstractions;

public interface IAuditService
{
    Task LogAsync(Guid? actorUserId, string? actorRole, Guid? companyId, string action,
        string entityType, Guid? entityId, string? beforeJson, string? afterJson,
        string? ip, string? userAgent, string? requestId, string? reason = null, CancellationToken ct = default);
}
