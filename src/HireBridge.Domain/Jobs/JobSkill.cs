using HireBridge.Domain.Common;

namespace HireBridge.Domain.Jobs;

public sealed class JobSkill : Entity
{
    public Guid JobId { get; private set; }
    public Guid SkillId { get; private set; }
    public bool IsRequired { get; private set; } = true;
    public decimal Weight { get; private set; } = 1.00m;
    public decimal? MinYears { get; private set; }
    public string? Level { get; private set; }

    private JobSkill() { }

    public static JobSkill Create(Guid jobId, Guid skillId, bool isRequired, decimal weight, decimal? minYears, string? level)
    {
        return new JobSkill
        {
            JobId = jobId,
            SkillId = skillId,
            IsRequired = isRequired,
            Weight = weight <= 0 || weight > 5 ? 1.00m : weight,
            MinYears = minYears,
            Level = level
        };
    }
}
