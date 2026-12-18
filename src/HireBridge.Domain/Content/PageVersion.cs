using HireBridge.Domain.Common;

namespace HireBridge.Domain.Content;

public sealed class PageVersion : Entity
{
    public Guid PageId { get; private set; }
    public int Version { get; private set; }
    public string Snapshot { get; private set; } = "{}";
    public Guid CreatedBy { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private PageVersion() { }

    public static PageVersion Create(Guid pageId, int version, string snapshot, Guid createdBy)
    {
        return new PageVersion
        {
            PageId = pageId,
            Version = version,
            Snapshot = snapshot,
            CreatedBy = createdBy
        };
    }
}
