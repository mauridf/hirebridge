using HireBridge.Domain.Common;

namespace HireBridge.Domain.Admin;

/// <summary>
/// Log de auditoria imutável (append-only). Alinhado a admin.audit_logs (particionada).
/// </summary>
public sealed class AuditLog : Entity
{
    public Guid? ActorUserId { get; private set; }
    public string? ActorRole { get; private set; }
    public Guid? CompanyId { get; private set; }
    public string Action { get; private set; } = default!;
    public string EntityType { get; private set; } = default!;
    public Guid? EntityId { get; private set; }
    public string? BeforeJson { get; private set; }
    public string? AfterJson { get; private set; }
    public string? Ip { get; private set; }
    public string? UserAgent { get; private set; }
    public string? RequestId { get; private set; }
    public string? Reason { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private AuditLog() { }

    public static AuditLog Create(Guid? actorUserId, string? actorRole, Guid? companyId, string action,
        string entityType, Guid? entityId, string? beforeJson, string? afterJson, string? ip, string? userAgent, string? requestId, string? reason = null)
    {
        return new AuditLog
        {
            ActorUserId = actorUserId,
            ActorRole = actorRole,
            CompanyId = companyId,
            Action = action,
            EntityType = entityType,
            EntityId = entityId,
            BeforeJson = beforeJson,
            AfterJson = afterJson,
            Ip = ip,
            UserAgent = userAgent,
            RequestId = requestId,
            Reason = reason
        };
    }
}
