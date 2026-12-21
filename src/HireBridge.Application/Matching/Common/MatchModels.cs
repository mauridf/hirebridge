namespace HireBridge.Application.Matching.Common;

public sealed record MatchInput(
    JobMatchInput Job,
    CandidateMatchInput Candidate);

public sealed record JobMatchInput(
    Guid JobId,
    string Title,
    string? Area,
    string Seniority,
    string EducationLevel,
    string WorkModel,
    string ContractType,
    int? SalaryMinCents,
    int? SalaryMaxCents,
    bool SalaryVisible,
    bool IsPcd,
    string? City,
    string? State,
    decimal? Latitude,
    decimal? Longitude,
    bool IsRemoteAnywhere,
    IReadOnlyList<JobSkillInput> Skills,
    IReadOnlyList<string> RequiredLanguages,
    string? RequiredLanguageLevel);

public sealed record JobSkillInput(Guid SkillId, string Name, bool IsRequired, decimal Weight, decimal? MinYears, string? Level);

public sealed record CandidateMatchInput(
    Guid CandidateId,
    string? Headline,
    string? DesiredRole,
    string? DesiredSeniority,
    string? City,
    string? State,
    decimal? Latitude,
    decimal? Longitude,
    bool WillingToRelocate,
    int? DesiredSalaryCents,
    bool IsPcd,
    IReadOnlyList<CandidateSkillInput> Skills,
    IReadOnlyList<CandidateLanguageInput> Languages,
    IReadOnlyList<CandidateExperienceInput> Experiences,
    IReadOnlyList<CandidateEducationInput> Education,
    int ProfileCompleteness,
    bool ProfileVerified,
    bool AvailabilityImmediate);

public sealed record CandidateSkillInput(Guid SkillId, string Name, string Level, decimal? YearsExperience);
public sealed record CandidateLanguageInput(string Language, string Proficiency);
public sealed record CandidateExperienceInput(string Title, string CompanyName, string? Description, int Months, bool IsCurrent);
public sealed record CandidateEducationInput(string Level, string Status);

public sealed record MatchResult(
    int Score,
    bool HardFiltersPassed,
    IReadOnlyList<string> HardFilterDetails,
    MatchBreakdown Breakdown);

public sealed record MatchBreakdown(
    int SkillsScore,
    int ExperienceScore,
    int EducationScore,
    int LocationScore,
    int SalaryScore,
    int LanguagesScore,
    int BonusPoints,
    IReadOnlyList<string> SkillsEvidence,
    IReadOnlyList<string> SkillsGaps,
    IReadOnlyList<string> ExperienceEvidence,
    IReadOnlyList<string> EducationEvidence,
    IReadOnlyList<string> LocationEvidence,
    IReadOnlyList<string> SalaryEvidence,
    IReadOnlyList<string> LanguageEvidence,
    IReadOnlyList<string> BonusReasons,
    IReadOnlyList<string> Highlights,
    IReadOnlyList<string> Gaps);
