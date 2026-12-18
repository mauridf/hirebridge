using HireBridge.Domain.Common;

namespace HireBridge.Domain.Candidates;

public sealed class CandidateProject : Entity
{
    public Guid UserId { get; private set; }
    public string Name { get; private set; } = default!;
    public string? Description { get; private set; }
    public string? Url { get; private set; }
    public string[] Stack { get; private set; } = [];
    public DateOnly? StartDate { get; private set; }
    public DateOnly? EndDate { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private CandidateProject() { }

    public static CandidateProject Create(Guid userId, string name, string? description, string? url, string[] stack, DateOnly? startDate, DateOnly? endDate)
    {
        return new CandidateProject
        {
            UserId = userId,
            Name = name.Trim(),
            Description = description,
            Url = url,
            Stack = stack ?? [],
            StartDate = startDate,
            EndDate = endDate
        };
    }
}
