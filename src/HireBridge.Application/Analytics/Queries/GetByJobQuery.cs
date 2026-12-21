using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Analytics.Queries;

public sealed record GetByJobQuery(Guid UserId, Guid CompanyId, DateOnly? From, DateOnly? To)
    : IRequest<Result<IReadOnlyList<JobAnalyticsItem>>>;

public sealed record JobAnalyticsItem(Guid JobId, string Title, int Views, int Applications, decimal Conversion, int Hires);

public sealed class GetByJobHandler(IAnalyticsRepository analytics, IMembershipService memberships)
    : IRequestHandler<GetByJobQuery, Result<IReadOnlyList<JobAnalyticsItem>>>
{
    public async Task<Result<IReadOnlyList<JobAnalyticsItem>>> Handle(GetByJobQuery query, CancellationToken ct)
    {
        var m = await memberships.GetActiveAsync(query.UserId, query.CompanyId, ct);
        if (m is null) return Result.Failure<IReadOnlyList<JobAnalyticsItem>>(Error.Forbidden("TENANT_FORBIDDEN", "Sem acesso."));
        var to = query.To ?? DateOnly.FromDateTime(DateTime.UtcNow);
        var from = query.From ?? to.AddDays(-30);
        return Result.Success(await analytics.GetByJobAsync(query.CompanyId, from, to, ct));
    }
}
