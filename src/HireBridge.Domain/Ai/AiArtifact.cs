using HireBridge.Domain.Ai.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Ai;

/// <summary>
/// Artefato gerado por IA (rascunho revisável). Alinhado a ai.ai_artifacts.
/// </summary>
public sealed class AiArtifact : AggregateRoot
{
    public Guid? RunId { get; private set; }
    public Guid? UserId { get; private set; }
    public Guid? CompanyId { get; private set; }
    public string Kind { get; private set; } = default!;
    public string? EntityType { get; private set; }
    public Guid? EntityId { get; private set; }
    public string ContentJson { get; private set; } = "{}";
    public AiArtifactStatus Status { get; private set; } = AiArtifactStatus.Draft;
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private AiArtifact() { }

    public static AiArtifact Create(Guid? runId, Guid? userId, Guid? companyId, string kind, string? entityType, Guid? entityId, string contentJson)
    {
        return new AiArtifact
        {
            RunId = runId,
            UserId = userId,
            CompanyId = companyId,
            Kind = kind,
            EntityType = entityType,
            EntityId = entityId,
            ContentJson = string.IsNullOrWhiteSpace(contentJson) ? "{}" : contentJson,
            Status = AiArtifactStatus.Draft
        };
    }

    public void Accept() { Status = AiArtifactStatus.Accepted; UpdatedAt = DateTime.UtcNow; }
    public void Discard() { Status = AiArtifactStatus.Discarded; UpdatedAt = DateTime.UtcNow; }
}
