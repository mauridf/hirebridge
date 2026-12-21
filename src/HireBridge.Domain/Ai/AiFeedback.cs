using HireBridge.Domain.Common;

namespace HireBridge.Domain.Ai;

public sealed class AiFeedback : Entity
{
    public Guid ArtifactId { get; private set; }
    public Guid UserId { get; private set; }
    public short? Rating { get; private set; }
    public string? Comment { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private AiFeedback() { }

    public static AiFeedback Create(Guid artifactId, Guid userId, short? rating, string? comment)
        => new() { ArtifactId = artifactId, UserId = userId, Rating = rating, Comment = comment };
}
