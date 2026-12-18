using HireBridge.Application.Common;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Jobs.Queries;

public sealed record PublicJobFilters(
    string? Q, string? City, string? WorkModel, string? ContractType,
    int? SalaryMin, bool? IsPcd, int Page, int PageSize, string Sort);

public sealed record PagedPublicJobs(IReadOnlyList<HireBridge.Domain.Jobs.Job> Items, int Page, int PageSize, int Total);

public sealed record SearchPublicJobsQuery(PublicJobFilters Filters) : IRequest<Result<PublicJobsResponse>>;

public sealed record PublicJobsResponse(
    IReadOnlyList<PublicJobListItem> Items, int Page, int PageSize, int Total, int TotalPages);

public sealed record PublicJobListItem(
    Guid Id, string Title, string Slug, string CompanyName, string CompanySlug, string? CompanyLogoUrl,
    string WorkModel, string ContractType, string? City, string? State,
    int? SalaryMinCents, int? SalaryMaxCents, bool SalaryVisible, DateTime? PublishedAt);

public sealed class SearchPublicJobsHandler(IJobRepository jobs, HireBridge.Application.Companies.Abstractions.ICompanyRepository companies)
    : IRequestHandler<SearchPublicJobsQuery, Result<PublicJobsResponse>>
{
    public async Task<Result<PublicJobsResponse>> Handle(SearchPublicJobsQuery query, CancellationToken ct)
    {
        var paged = await jobs.SearchPublicAsync(query.Filters, ct);
        var companyIds = paged.Items.Select(j => j.CompanyId).Distinct().ToList();
        var companyMap = new Dictionary<Guid, HireBridge.Domain.Companies.Company>();
        foreach (var cid in companyIds)
        {
            var c = await companies.GetByIdAsync(cid, ct);
            if (c is not null) companyMap[cid] = c;
        }

        var items = paged.Items.Select(j =>
        {
            var c = companyMap.GetValueOrDefault(j.CompanyId);
            var loc = j.Locations.FirstOrDefault();
            return new PublicJobListItem(j.Id, j.Title, j.Slug, c?.TradeName ?? "", c?.Slug ?? "", c?.LogoUrl,
                j.WorkModel.ToString().ToLowerInvariant(), j.ContractType.ToString().ToLowerInvariant(),
                loc?.City, loc?.State, j.SalaryMinCents, j.SalaryMaxCents, j.SalaryVisible, j.PublishedAt);
        }).ToList();

        var totalPages = (int)Math.Ceiling(paged.Total / (double)paged.PageSize);
        return Result.Success(new PublicJobsResponse(items, paged.Page, paged.PageSize, paged.Total, totalPages));
    }
}
