using HireBridge.Domain.Common;

namespace HireBridge.Domain.Jobs;

public sealed class JobBenefit : Entity
{
    public Guid JobId { get; private set; }
    public string Name { get; private set; } = default!;
    public string? Description { get; private set; }
    public int? ValueCents { get; private set; }
    public int SortOrder { get; private set; }

    private JobBenefit() { }

    public static JobBenefit Create(Guid jobId, string name, string? description, int? valueCents, int sortOrder)
    {
        return new JobBenefit
        {
            JobId = jobId,
            Name = name.Trim(),
            Description = description,
            ValueCents = valueCents,
            SortOrder = sortOrder
        };
    }
}
