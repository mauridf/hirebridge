using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using MediatR;

namespace HireBridge.Application.Companies.Queries;

public sealed record GetCompaniesQuery(Guid UserId) : IRequest<Result<IReadOnlyList<CompanyListItem>>>;

public sealed record CompanyListItem(Guid Id, string Name, string Slug, string Role, int ActiveJobs);

public sealed class GetCompaniesHandler(
    ICompanyRepository companies,
    ICompanyMembershipRepository memberships)
    : IRequestHandler<GetCompaniesQuery, Result<IReadOnlyList<CompanyListItem>>>
{
    public async Task<Result<IReadOnlyList<CompanyListItem>>> Handle(GetCompaniesQuery query, CancellationToken ct)
    {
        var list = await companies.ListByUserAsync(query.UserId, ct);
        var userMemberships = await memberships.ListByUserAsync(query.UserId, ct);
        var roleByCompany = userMemberships.ToDictionary(m => m.CompanyId, m => m.Role.ToString().ToLowerInvariant());

        var items = list.Select(c => new CompanyListItem(
            c.Id,
            c.TradeName,
            c.Slug,
            roleByCompany.TryGetValue(c.Id, out var r) ? r : "viewer",
            0 // activeJobs virá da E09 (Jobs)
        )).ToList();

        return Result.Success<IReadOnlyList<CompanyListItem>>(items);
    }
}
