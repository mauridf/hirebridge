using HireBridge.Domain.Common;

namespace HireBridge.Domain.Ats;

public sealed class TalentPoolEntry : Entity
{
    public Guid CompanyId { get; private set; }
    public Guid CandidateId { get; private set; }
    public string Source { get; private set; } = "application";
    public string[] Tags { get; private set; } = [];
    public string? Notes { get; private set; }
    public long? ConsentId { get; private set; }
    public DateTime ExpiresAt { get; private set; }
    public Guid CreatedBy { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private TalentPoolEntry() { }

    public static TalentPoolEntry Create(Guid companyId, Guid candidateId, Guid createdBy, string? tags, string? notes, int retentionMonths = 12)
    {
        return new TalentPoolEntry
        {
            CompanyId = companyId,
            CandidateId = candidateId,
            CreatedBy = createdBy,
            Tags = tags is null ? [] : tags.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries),
            Notes = notes,
            ExpiresAt = DateTime.UtcNow.AddMonths(retentionMonths)
        };
    }
}
