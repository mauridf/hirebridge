using HireBridge.Domain.Common;
using HireBridge.Domain.Jobs.Enums;

namespace HireBridge.Domain.Jobs;

public sealed class JobStage : Entity
{
    public Guid JobId { get; private set; }
    public string Name { get; private set; } = default!;
    public StageKind Kind { get; private set; }
    public int SortOrder { get; private set; }
    public int? SlaDays { get; private set; }
    public bool IsDefault { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private JobStage() { }

    public static JobStage Create(Guid jobId, string name, StageKind kind, int sortOrder, int? slaDays)
    {
        return new JobStage
        {
            JobId = jobId,
            Name = name.Trim(),
            Kind = kind,
            SortOrder = sortOrder,
            SlaDays = slaDays
        };
    }
}
