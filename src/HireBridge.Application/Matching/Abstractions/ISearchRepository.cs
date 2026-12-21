namespace HireBridge.Application.Matching.Abstractions;

public interface ISearchRepository
{
    Task<IReadOnlyList<JobSearchHit>> SearchJobsAsync(JobSearchFilters filters, float[]? queryEmbedding, CancellationToken ct = default);
    Task<IReadOnlyList<CandidateSearchHit>> SearchCandidatesAsync(CandidateSearchFilters filters, float[]? queryEmbedding, CancellationToken ct = default);
}

public sealed record JobSearchFilters(
    string? Q, string? City, string? WorkModel, string? ContractType,
    int? SalaryMin, bool? IsPcd, int Page, int PageSize, string Sort);

public sealed record CandidateSearchFilters(
    string? Q, string[]? Skills, string? City, int? MinYears, string? Availability,
    int Page, int PageSize);

public sealed record JobSearchHit(Guid JobId, Guid CompanyId, string Title, string Slug, string CompanyName, string CompanySlug,
    string? CompanyLogoUrl, string WorkModel, string ContractType, string? City, string? State,
    int? SalaryMinCents, int? SalaryMaxCents, bool SalaryVisible, DateTime? PublishedAt, double TextRank, double? VectorScore);

public sealed record CandidateSearchHit(Guid CandidateId, string? Headline, string? City, string? State,
    string[] Skills, string? DesiredRole, string? Availability, double TextRank, double? VectorScore);
