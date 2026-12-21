using HireBridge.Domain.Admin.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Admin;

public sealed class LgpdRequest : AggregateRoot
{
    public Guid UserId { get; private set; }
    public LgpdRequestType Type { get; private set; }
    public LgpdRequestStatus Status { get; private set; } = LgpdRequestStatus.Pending;
    public string? Notes { get; private set; }
    public Guid? FileId { get; private set; }
    public DateTime RequestedAt { get; private set; } = DateTime.UtcNow;
    public DateTime DueAt { get; private set; }
    public DateTime? CompletedAt { get; private set; }
    public Guid? HandledBy { get; private set; }

    public Guid? RequestedBy { get; private set; }

    private LgpdRequest() { }

    public static LgpdRequest Create(Guid userId, LgpdRequestType type, Guid? requestedBy = null, int dueDays = 15)
        => new() { UserId = userId, Type = type, RequestedBy = requestedBy ?? userId, DueAt = DateTime.UtcNow.AddDays(dueDays) };

    public void StartProcessing(Guid handledBy)
    {
        Status = LgpdRequestStatus.Processing;
        HandledBy = handledBy;
    }

    public void Complete(Guid? fileId = null)
    {
        Status = LgpdRequestStatus.Completed;
        CompletedAt = DateTime.UtcNow;
        if (fileId.HasValue) FileId = fileId;
    }

    public void Reject(Guid handledBy, string notes)
    {
        Status = LgpdRequestStatus.Rejected;
        HandledBy = handledBy;
        Notes = notes;
        CompletedAt = DateTime.UtcNow;
    }
}
