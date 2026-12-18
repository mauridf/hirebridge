using HireBridge.Domain.Common;

namespace HireBridge.Domain.Ats;

public sealed class ApplicationEvent : Entity
{
    public Guid ApplicationId { get; private set; }
    public string Type { get; private set; } = default!;
    public string? FromStatus { get; private set; }
    public string? ToStatus { get; private set; }
    public Guid? FromStageId { get; private set; }
    public Guid? ToStageId { get; private set; }
    public Guid? ActorId { get; private set; }
    public string? Note { get; private set; }
    public string? MetadataJson { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private ApplicationEvent() { }

    public static ApplicationEvent Create(
        Guid applicationId, string type, string? fromStatus, string? toStatus,
        Guid? fromStageId, Guid? toStageId, Guid? actorId, string? note, string? metadataJson)
    {
        return new ApplicationEvent
        {
            ApplicationId = applicationId,
            Type = type,
            FromStatus = fromStatus,
            ToStatus = toStatus,
            FromStageId = fromStageId,
            ToStageId = toStageId,
            ActorId = actorId,
            Note = note,
            MetadataJson = metadataJson
        };
    }
}
