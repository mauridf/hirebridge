using System.Text.Json;
using System.Text.Json.Serialization;

namespace HireBridge.Application.Resumes.Common;

/// <summary>
/// Snapshot do conteúdo do currículo (armazenado em CandidateResume.ContentJson).
/// </summary>
public sealed class ResumeContent
{
    public ResumeHeader Header { get; set; } = new();
    public string? Summary { get; set; }
    public List<ResumeExperience> Experiences { get; set; } = [];
    public List<ResumeEducation> Education { get; set; } = [];
    public List<ResumeSkill> Skills { get; set; } = [];
    public List<ResumeLanguage> Languages { get; set; } = [];
    public List<ResumeCertification> Certifications { get; set; } = [];
    public List<ResumeProject> Projects { get; set; } = [];

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
        WriteIndented = false
    };

    public string ToJson() => JsonSerializer.Serialize(this, JsonOptions);

    public static ResumeContent FromJson(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return new ResumeContent();
        try
        {
            return JsonSerializer.Deserialize<ResumeContent>(json, JsonOptions) ?? new ResumeContent();
        }
        catch
        {
            return new ResumeContent();
        }
    }
}

public sealed class ResumeHeader
{
    public string? FullName { get; set; }
    public string? Headline { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? City { get; set; }
    public string? State { get; set; }
    public string? LinkedinUrl { get; set; }
    public string? GithubUrl { get; set; }
    public string? PortfolioUrl { get; set; }
}

public sealed class ResumeExperience
{
    public string CompanyName { get; set; } = "";
    public string Title { get; set; } = "";
    public string? EmploymentType { get; set; }
    public string? Location { get; set; }
    public string? WorkModel { get; set; }
    public string StartDate { get; set; } = "";
    public string? EndDate { get; set; }
    public bool IsCurrent { get; set; }
    public string? Description { get; set; }
    public List<string> Achievements { get; set; } = [];
    public List<string> Skills { get; set; } = [];
    public int SortOrder { get; set; }
}

public sealed class ResumeEducation
{
    public string Institution { get; set; } = "";
    public string Degree { get; set; } = "";
    public string? FieldOfStudy { get; set; }
    public string Level { get; set; } = "";
    public int? StartYear { get; set; }
    public int? EndYear { get; set; }
    public string Status { get; set; } = "completed";
    public string? Description { get; set; }
}

public sealed class ResumeSkill
{
    public string Name { get; set; } = "";
    public string Level { get; set; } = "intermediario";
    public decimal? YearsExperience { get; set; }
}

public sealed class ResumeLanguage
{
    public string Language { get; set; } = "";
    public string Proficiency { get; set; } = "intermediario";
}

public sealed class ResumeCertification
{
    public string Name { get; set; } = "";
    public string? Issuer { get; set; }
    public string? IssueDate { get; set; }
    public string? ExpiryDate { get; set; }
    public string? CredentialUrl { get; set; }
}

public sealed class ResumeProject
{
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    public string? Url { get; set; }
    public List<string> Stack { get; set; } = [];
    public string? StartDate { get; set; }
    public string? EndDate { get; set; }
}
