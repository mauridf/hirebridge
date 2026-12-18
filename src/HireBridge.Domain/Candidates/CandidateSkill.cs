using HireBridge.Domain.Candidates.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Candidates;

public sealed class CandidateSkill : Entity
{
    public Guid UserId { get; private set; }
    public Guid SkillId { get; private set; }
    public SkillLevel Level { get; private set; } = SkillLevel.Intermediario;
    public decimal? YearsExperience { get; private set; }
    public string? Evidence { get; private set; }

    private CandidateSkill() { }

    public static CandidateSkill Create(Guid userId, Guid skillId, SkillLevel level, decimal? yearsExperience, string? evidence)
    {
        return new CandidateSkill
        {
            UserId = userId,
            SkillId = skillId,
            Level = level,
            YearsExperience = yearsExperience,
            Evidence = evidence
        };
    }

    public void Update(SkillLevel level, decimal? yearsExperience, string? evidence)
    {
        Level = level;
        YearsExperience = yearsExperience;
        Evidence = evidence;
    }
}
