using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Candidates.Queries;

public sealed record GetProfileQuery(Guid UserId) : IRequest<Result<ProfileResponse>>;

public sealed record ProfileResponse(
    Guid UserId, string? Headline, string? Summary, DateOnly? BirthDate, string? Pronouns,
    string? Zipcode, string? Street, string? Number, string? Complement, string? District,
    string? City, string? State, string? Country, string? LinkedinUrl, string? GithubUrl,
    string? PortfolioUrl, string? WebsiteUrl, string? DesiredRole, string? DesiredSeniority,
    int? DesiredSalaryCents, string? Availability, bool WillingToRelocate,
    string Visibility, short Completeness, short? AtsScore, bool IsPcd,
    IReadOnlyList<ExperienceDto> Experiences, IReadOnlyList<EducationDto> Education,
    IReadOnlyList<SkillDto> Skills, IReadOnlyList<LanguageDto> Languages,
    IReadOnlyList<CertificationDto> Certifications, IReadOnlyList<ProjectDto> Projects,
    PreferenceDto? Preferences);

public sealed record ExperienceDto(Guid Id, string CompanyName, string Title, string? EmploymentType, string? Location, string? WorkModel, DateOnly StartDate, DateOnly? EndDate, bool IsCurrent, string? Description, string AchievementsJson, string[] Skills, int SortOrder);
public sealed record EducationDto(Guid Id, string Institution, string Degree, string? FieldOfStudy, string Level, int? StartYear, int? EndYear, string Status, string? Description);
public sealed record SkillDto(Guid SkillId, string Name, string Level, decimal? YearsExperience, string? Evidence);
public sealed record LanguageDto(Guid Id, string Language, string Proficiency);
public sealed record CertificationDto(Guid Id, string Name, string? Issuer, DateOnly? IssueDate, DateOnly? ExpiryDate, string? CredentialUrl);
public sealed record ProjectDto(Guid Id, string Name, string? Description, string? Url, string[] Stack, DateOnly? StartDate, DateOnly? EndDate);
public sealed record PreferenceDto(string[] DesiredTitles, string[] DesiredLocations, string[] DesiredWorkModels, string[] DesiredContracts, string[] DesiredIndustries, int? MinSalaryCents, string? Availability, bool Relocate);

public sealed class GetProfileHandler(
    ICandidateProfileRepository profiles,
    ICandidateExperienceRepository experiences,
    ICandidateEducationRepository educations,
    ICandidateSkillRepository skills,
    ISkillRepository skillCatalog,
    ICandidateLanguageRepository languages,
    ICandidateCertificationRepository certs,
    ICandidateProjectRepository projects,
    ICandidatePreferenceRepository prefs)
    : IRequestHandler<GetProfileQuery, Result<ProfileResponse>>
{
    public async Task<Result<ProfileResponse>> Handle(GetProfileQuery query, CancellationToken ct)
    {
        var profile = await profiles.GetByUserIdAsync(query.UserId, ct);
        if (profile is null) return Result.Failure<ProfileResponse>(Error.NotFound("NOT_FOUND", "Perfil não encontrado."));

        var exps = await experiences.ListByUserAsync(query.UserId, ct);
        var edus = await educations.ListByUserAsync(query.UserId, ct);
        var skillList = await skills.ListByUserAsync(query.UserId, ct);
        var langs = await languages.ListByUserAsync(query.UserId, ct);
        var certList = await certs.ListByUserAsync(query.UserId, ct);
        var projList = await projects.ListByUserAsync(query.UserId, ct);
        var pref = await prefs.GetByUserIdAsync(query.UserId, ct);

        var skillDtos = new List<SkillDto>();
        foreach (var s in skillList)
        {
            var cat = await skillCatalog.GetByIdAsync(s.SkillId, ct);
            skillDtos.Add(new SkillDto(s.SkillId, cat?.Name ?? "?", s.Level.ToString().ToLowerInvariant(), s.YearsExperience, s.Evidence));
        }

        var response = new ProfileResponse(
            profile.UserId, profile.Headline, profile.Summary, profile.BirthDate, profile.Pronouns,
            profile.Zipcode, profile.Street, profile.Number, profile.Complement, profile.District,
            profile.City, profile.State, profile.Country, profile.LinkedinUrl, profile.GithubUrl,
            profile.PortfolioUrl, profile.WebsiteUrl, profile.DesiredRole, profile.DesiredSeniority,
            profile.DesiredSalaryCents, profile.Availability?.ToString().ToLowerInvariant(), profile.WillingToRelocate,
            profile.Visibility.ToString().ToLowerInvariant(), profile.Completeness, profile.AtsScore, profile.IsPcd,
            exps.Select(e => new ExperienceDto(e.Id, e.CompanyName, e.Title, e.EmploymentType, e.Location, e.WorkModel, e.StartDate, e.EndDate, e.IsCurrent, e.Description, e.AchievementsJson, e.Skills, e.SortOrder)).ToList(),
            edus.Select(e => new EducationDto(e.Id, e.Institution, e.Degree, e.FieldOfStudy, e.Level, e.StartYear, e.EndYear, e.Status.ToString().ToLowerInvariant(), e.Description)).ToList(),
            skillDtos,
            langs.Select(l => new LanguageDto(l.Id, l.Language, l.Proficiency.ToString().ToLowerInvariant())).ToList(),
            certList.Select(c => new CertificationDto(c.Id, c.Name, c.Issuer, c.IssueDate, c.ExpiryDate, c.CredentialUrl)).ToList(),
            projList.Select(p => new ProjectDto(p.Id, p.Name, p.Description, p.Url, p.Stack, p.StartDate, p.EndDate)).ToList(),
            pref is null ? null : new PreferenceDto(pref.DesiredTitles, pref.DesiredLocations, pref.DesiredWorkModels, pref.DesiredContracts, pref.DesiredIndustries, pref.MinSalaryCents, pref.Availability, pref.Relocate));

        return Result.Success(response);
    }
}
