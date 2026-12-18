using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Candidates;

namespace HireBridge.Application.Resumes.Common;

/// <summary>
/// Monta o ResumeContent a partir do CandidateProfile + experiências, formação, skills, etc.
/// Nunca inventa dados: usa apenas o que o candidato cadastrou.
/// </summary>
public sealed class ResumeBuilder(
    ICandidateProfileRepository profiles,
    ICandidateExperienceRepository experiences,
    ICandidateEducationRepository educations,
    ICandidateSkillRepository skills,
    ICandidateLanguageRepository languages,
    ICandidateCertificationRepository certifications,
    ICandidateProjectRepository projects,
    ISkillRepository skillCatalog) : IResumeBuilder
{
    public async Task<ResumeContent> BuildFromProfileAsync(Guid userId, string? fullName, string? email, CancellationToken ct = default)
    {
        var profile = await profiles.GetByUserIdAsync(userId, ct);
        var content = new ResumeContent();

        if (profile is not null)
        {
            content.Header = new ResumeHeader
            {
                FullName = fullName ?? "",
                Headline = profile.Headline,
                Email = email,
                Phone = null,
                City = profile.City,
                State = profile.State,
                LinkedinUrl = profile.LinkedinUrl,
                GithubUrl = profile.GithubUrl,
                PortfolioUrl = profile.PortfolioUrl
            };
            content.Summary = profile.Summary;
        }
        else
        {
            content.Header = new ResumeHeader { FullName = fullName ?? "", Email = email };
        }

        var exps = await experiences.ListByUserAsync(userId, ct);
        content.Experiences = exps.Select(e => new ResumeExperience
        {
            CompanyName = e.CompanyName,
            Title = e.Title,
            EmploymentType = e.EmploymentType,
            Location = e.Location,
            WorkModel = e.WorkModel,
            StartDate = e.StartDate.ToString("yyyy-MM"),
            EndDate = e.EndDate?.ToString("yyyy-MM"),
            IsCurrent = e.IsCurrent,
            Description = e.Description,
            Achievements = ParseStringArray(e.AchievementsJson),
            Skills = e.Skills.ToList(),
            SortOrder = e.SortOrder
        }).ToList();

        var edus = await educations.ListByUserAsync(userId, ct);
        content.Education = edus.Select(e => new ResumeEducation
        {
            Institution = e.Institution,
            Degree = e.Degree,
            FieldOfStudy = e.FieldOfStudy,
            Level = e.Level,
            StartYear = e.StartYear,
            EndYear = e.EndYear,
            Status = e.Status.ToString().ToLowerInvariant(),
            Description = e.Description
        }).ToList();

        var skillList = await skills.ListByUserAsync(userId, ct);
        var skillDtos = new List<ResumeSkill>();
        foreach (var s in skillList)
        {
            var catalog = await skillCatalog.GetByIdAsync(s.SkillId, ct);
            skillDtos.Add(new ResumeSkill
            {
                Name = catalog?.Name ?? "?",
                Level = s.Level.ToString().ToLowerInvariant(),
                YearsExperience = s.YearsExperience
            });
        }
        content.Skills = skillDtos;

        var langs = await languages.ListByUserAsync(userId, ct);
        content.Languages = langs.Select(l => new ResumeLanguage
        {
            Language = l.Language,
            Proficiency = l.Proficiency.ToString().ToLowerInvariant()
        }).ToList();

        var certs = await certifications.ListByUserAsync(userId, ct);
        content.Certifications = certs.Select(c => new ResumeCertification
        {
            Name = c.Name,
            Issuer = c.Issuer,
            IssueDate = c.IssueDate?.ToString("yyyy-MM"),
            ExpiryDate = c.ExpiryDate?.ToString("yyyy-MM"),
            CredentialUrl = c.CredentialUrl
        }).ToList();

        var projs = await projects.ListByUserAsync(userId, ct);
        content.Projects = projs.Select(p => new ResumeProject
        {
            Name = p.Name,
            Description = p.Description,
            Url = p.Url,
            Stack = p.Stack.ToList(),
            StartDate = p.StartDate?.ToString("yyyy-MM"),
            EndDate = p.EndDate?.ToString("yyyy-MM")
        }).ToList();

        return content;
    }

    private static List<string> ParseStringArray(string json)
    {
        if (string.IsNullOrWhiteSpace(json)) return [];
        try
        {
            return System.Text.Json.JsonSerializer.Deserialize<List<string>>(json) ?? [];
        }
        catch
        {
            return [];
        }
    }
}
