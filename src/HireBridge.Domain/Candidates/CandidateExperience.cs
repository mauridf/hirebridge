using HireBridge.Domain.Common;

namespace HireBridge.Domain.Candidates;

public sealed class CandidateExperience : Entity
{
    public Guid UserId { get; private set; }
    public string CompanyName { get; private set; } = default!;
    public string Title { get; private set; } = default!;
    public string? EmploymentType { get; private set; }
    public string? Location { get; private set; }
    public string? WorkModel { get; private set; }
    public DateOnly StartDate { get; private set; }
    public DateOnly? EndDate { get; private set; }
    public bool IsCurrent { get; private set; }
    public string? Description { get; private set; }
    public string AchievementsJson { get; private set; } = "[]";
    public string[] Skills { get; private set; } = [];
    public int SortOrder { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private CandidateExperience() { }

    public static CandidateExperience Create(
        Guid userId, string companyName, string title, string? employmentType, string? location,
        string? workModel, DateOnly startDate, DateOnly? endDate, bool isCurrent,
        string? description, string achievementsJson, string[] skills, int sortOrder)
    {
        return new CandidateExperience
        {
            UserId = userId,
            CompanyName = companyName.Trim(),
            Title = title.Trim(),
            EmploymentType = employmentType,
            Location = location,
            WorkModel = workModel,
            StartDate = startDate,
            EndDate = endDate,
            IsCurrent = isCurrent,
            Description = description,
            AchievementsJson = string.IsNullOrWhiteSpace(achievementsJson) ? "[]" : achievementsJson,
            Skills = skills ?? [],
            SortOrder = sortOrder
        };
    }

    public void Update(
        string companyName, string title, string? employmentType, string? location,
        string? workModel, DateOnly startDate, DateOnly? endDate, bool isCurrent,
        string? description, string achievementsJson, string[] skills, int sortOrder)
    {
        CompanyName = companyName.Trim();
        Title = title.Trim();
        EmploymentType = employmentType;
        Location = location;
        WorkModel = workModel;
        StartDate = startDate;
        EndDate = endDate;
        IsCurrent = isCurrent;
        Description = description;
        AchievementsJson = string.IsNullOrWhiteSpace(achievementsJson) ? "[]" : achievementsJson;
        Skills = skills ?? [];
        SortOrder = sortOrder;
        UpdatedAt = DateTime.UtcNow;
    }
}
