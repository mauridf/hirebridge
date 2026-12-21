using HireBridge.Domain.Admin.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Admin;

public sealed class ModerationCase : AggregateRoot
{
    public Guid? ReporterId { get; private set; }
    public ModerationEntityType EntityType { get; private set; }
    public Guid EntityId { get; private set; }
    public Guid? CompanyId { get; private set; }
    public string Reason { get; private set; } = default!;
    public string? Details { get; private set; }
    public ModerationStatus Status { get; private set; } = ModerationStatus.Open;
    public string? Resolution { get; private set; }
    public Guid? ReviewedBy { get; private set; }
    public DateTime? ReviewedAt { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private ModerationCase() { }

    public static ModerationCase Create(Guid? reporterId, ModerationEntityType entityType, Guid entityId, Guid? companyId, string reason, string? details)
        => new() { ReporterId = reporterId, EntityType = entityType, EntityId = entityId, CompanyId = companyId, Reason = reason, Details = details };

    public void StartReview(Guid reviewerId)
    {
        Status = ModerationStatus.Reviewing;
        ReviewedBy = reviewerId;
        ReviewedAt = DateTime.UtcNow;
    }

    public void Resolve(Guid reviewerId, string resolution)
    {
        Status = ModerationStatus.Resolved;
        Resolution = resolution;
        ReviewedBy = reviewerId;
        ReviewedAt = DateTime.UtcNow;
    }

    public void Dismiss(Guid reviewerId, string resolution)
    {
        Status = ModerationStatus.Dismissed;
        Resolution = resolution;
        ReviewedBy = reviewerId;
        ReviewedAt = DateTime.UtcNow;
    }
}
