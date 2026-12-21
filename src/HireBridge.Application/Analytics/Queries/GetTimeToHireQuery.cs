using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Analytics.Queries;

public sealed record GetTimeToHireQuery(Guid UserId, Guid CompanyId, DateOnly? From, DateOnly? To)
    : IRequest<Result<decimal?>>;

public sealed class GetTimeToHireHandler(IAnalyticsRepository analytics, IMembershipService memberships)
    : IRequestHandler<GetTimeToHireQuery, Result<decimal?>>
{
    public async Task<Result<decimal?>> Handle(GetTimeToHireQuery query, CancellationToken ct)
    {
        var m = await memberships.GetActiveAsync(query.UserId, query.CompanyId, ct);
        if (m is null) return Result.Failure<decimal?>(Error.Forbidden("TENANT_FORBIDDEN", "Sem acesso."));
        var to = query.To ?? DateOnly.FromDateTime(DateTime.UtcNow);
        var from = query.From ?? to.AddDays(-30);
        return Result.Success(await analytics.GetTimeToHireAsync(query.CompanyId, from, to, ct));
    }
}
