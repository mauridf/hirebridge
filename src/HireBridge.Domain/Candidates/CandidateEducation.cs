using HireBridge.Domain.Candidates.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Candidates;

public sealed class CandidateEducation : Entity
{
    public Guid UserId { get; private set; }
    public string Institution { get; private set; } = default!;
    public string Degree { get; private set; } = default!;
    public string? FieldOfStudy { get; private set; }
    public string Level { get; private set; } = default!;
    public int? StartYear { get; private set; }
    public int? EndYear { get; private set; }
    public EducationStatus Status { get; private set; } = EducationStatus.Completed;
    public string? Description { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private CandidateEducation() { }

    public static CandidateEducation Create(
        Guid userId, string institution, string degree, string? fieldOfStudy, string level,
        int? startYear, int? endYear, EducationStatus status, string? description)
    {
        return new CandidateEducation
        {
            UserId = userId,
            Institution = institution.Trim(),
            Degree = degree.Trim(),
            FieldOfStudy = fieldOfStudy,
            Level = level,
            StartYear = startYear,
            EndYear = endYear,
            Status = status,
            Description = description
        };
    }

    public void Update(
        string institution, string degree, string? fieldOfStudy, string level,
        int? startYear, int? endYear, EducationStatus status, string? description)
    {
        Institution = institution.Trim();
        Degree = degree.Trim();
        FieldOfStudy = fieldOfStudy;
        Level = level;
        StartYear = startYear;
        EndYear = endYear;
        Status = status;
        Description = description;
        UpdatedAt = DateTime.UtcNow;
    }
}
