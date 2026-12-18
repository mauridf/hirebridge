using HireBridge.Domain.Common;

namespace HireBridge.Domain.Ats;

public sealed class ApplicationNote : Entity
{
    public Guid ApplicationId { get; private set; }
    public Guid AuthorId { get; private set; }
    public string Body { get; private set; } = default!;
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private ApplicationNote() { }

    public static ApplicationNote Create(Guid applicationId, Guid authorId, string body)
        => new() { ApplicationId = applicationId, AuthorId = authorId, Body = body.Trim() };
}
