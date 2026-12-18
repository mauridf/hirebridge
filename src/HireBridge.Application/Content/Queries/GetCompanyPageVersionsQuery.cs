using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Content.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Content.Queries;

public sealed record GetCompanyPageVersionsQuery(Guid UserId, Guid CompanyId) : IRequest<Result<IReadOnlyList<PageVersionDto>>>;
public sealed record PageVersionDto(Guid Id, int Version, string Snapshot, DateTime CreatedAt);

public sealed class GetCompanyPageVersionsHandler(ICompanyPageRepository pages, IMembershipService memberships)
    : IRequestHandler<GetCompanyPageVersionsQuery, Result<IReadOnlyList<PageVersionDto>>>
{
    public async Task<Result<IReadOnlyList<PageVersionDto>>> Handle(GetCompanyPageVersionsQuery query, CancellationToken ct)
    {
        var m = await memberships.GetActiveAsync(query.UserId, query.CompanyId, ct);
        if (m is null) return Result.Failure<IReadOnlyList<PageVersionDto>>(Error.Forbidden("TENANT_FORBIDDEN", "Sem acesso."));
        var page = await pages.GetByCompanyAsync(query.CompanyId, ct);
        if (page is null) return Result.Failure<IReadOnlyList<PageVersionDto>>(Error.NotFound());
        var versions = await pages.ListVersionsAsync(page.Id, ct);
        return Result.Success<IReadOnlyList<PageVersionDto>>(versions.Select(v => new PageVersionDto(v.Id, v.Version, v.Snapshot, v.CreatedAt)).ToList());
    }
}
