using HireBridge.Application.Common;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Jobs.Queries;

public sealed record GetSimilarJobsQuery(string Slug) : IRequest<Result<IReadOnlyList<PublicJobListItem>>>;

public sealed class GetSimilarJobsHandler(IJobRepository jobs, HireBridge.Application.Companies.Abstractions.ICompanyRepository companies)
    : IRequestHandler<GetSimilarJobsQuery, Result<IReadOnlyList<PublicJobListItem>>>
{
    public async Task<Result<IReadOnlyList<PublicJobListItem>>> Handle(GetSimilarJobsQuery query, CancellationToken ct)
    {
        var job = await jobs.GetBySlugAsync(query.Slug, ct);
        if (job is null) return Result.Success<IReadOnlyList<PublicJobListItem>>([]);

        var filters = new PublicJobFilters(null, job.Locations.FirstOrDefault()?.City, job.WorkModel.ToString().ToLowerInvariant(),
            null, null, null, 1, 4, "recent");
        var paged = await jobs.SearchPublicAsync(filters, ct);
        var similar = paged.Items.Where(j => j.Id != job.Id).Take(4).ToList();
        var companyMap = new Dictionary<Guid, HireBridge.Domain.Companies.Company>();
        foreach (var cid in similar.Select(j => j.CompanyId).Distinct())
        {
            var c = await companies.GetByIdAsync(cid, ct);
            if (c is not null) companyMap[cid] = c;
        }

        var items = similar.Select(j =>
        {
            var c = companyMap.GetValueOrDefault(j.CompanyId);
            var loc = j.Locations.FirstOrDefault();
            return new PublicJobListItem(
                j.Id, j.Title, j.Slug, c?.TradeName ?? "", c?.Slug ?? "", c?.LogoUrl,
                j.WorkModel.ToString().ToLowerInvariant(), j.ContractType.ToString().ToLowerInvariant(),
                loc?.City, loc?.State, j.SalaryMinCents, j.SalaryMaxCents, j.SalaryVisible, j.PublishedAt);
        }).ToList();

        return Result.Success<IReadOnlyList<PublicJobListItem>>(items);
    }
}
