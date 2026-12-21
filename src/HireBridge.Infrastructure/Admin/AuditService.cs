using HireBridge.Application.Admin.Abstractions;
using HireBridge.Domain.Admin;
using HireBridge.Infrastructure.Persistence;

namespace HireBridge.Infrastructure.Admin;

public sealed class AuditService(HireBridgeDbContext db) : IAuditService
{
    public async Task LogAsync(Guid? actorUserId, string? actorRole, Guid? companyId, string action,
        string entityType, Guid? entityId, string? beforeJson, string? afterJson,
        string? ip, string? userAgent, string? requestId, string? reason = null, CancellationToken ct = default)
    {
        var log = AuditLog.Create(actorUserId, actorRole, companyId, action, entityType, entityId,
            beforeJson, afterJson, ip, userAgent, requestId, reason);
        await db.AuditLogs.AddAsync(log, ct);
        await db.SaveChangesAsync(ct);
    }
}
