using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Analytics.Queries;

public sealed record GetFunnelQuery(Guid UserId, Guid CompanyId, DateOnly? From, DateOnly? To)
    : IRequest<Result<IReadOnlyList<FunnelStage>>>;

public sealed class GetFunnelHandler(IAnalyticsRepository analytics, IMembershipService memberships)
    : IRequestHandler<GetFunnelQuery, Result<IReadOnlyList<FunnelStage>>>
{
    public async Task<Result<IReadOnlyList<FunnelStage>>> Handle(GetFunnelQuery query, CancellationToken ct)
    {
        var m = await memberships.GetActiveAsync(query.UserId, query.CompanyId, ct);
        if (m is null) return Result.Failure<IReadOnlyList<FunnelStage>>(Error.Forbidden("TENANT_FORBIDDEN", "Sem acesso."));
        var to = query.To ?? DateOnly.FromDateTime(DateTime.UtcNow);
        var from = query.From ?? to.AddDays(-30);
        return Result.Success(await analytics.GetFunnelAsync(query.CompanyId, from, to, ct));
    }
}
