using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Analytics.Queries;

public sealed record GetSourcesQuery(Guid UserId, Guid CompanyId, DateOnly? From, DateOnly? To)
    : IRequest<Result<IReadOnlyList<SourceCount>>>;

public sealed class GetSourcesHandler(IAnalyticsRepository analytics, IMembershipService memberships)
    : IRequestHandler<GetSourcesQuery, Result<IReadOnlyList<SourceCount>>>
{
    public async Task<Result<IReadOnlyList<SourceCount>>> Handle(GetSourcesQuery query, CancellationToken ct)
    {
        var m = await memberships.GetActiveAsync(query.UserId, query.CompanyId, ct);
        if (m is null) return Result.Failure<IReadOnlyList<SourceCount>>(Error.Forbidden("TENANT_FORBIDDEN", "Sem acesso."));
        var to = query.To ?? DateOnly.FromDateTime(DateTime.UtcNow);
        var from = query.From ?? to.AddDays(-30);
        return Result.Success(await analytics.GetSourcesAsync(query.CompanyId, from, to, ct));
    }
}
