using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Analytics.Queries;

public sealed record GetPlatformMetricsSeriesQuery(int Days = 30)
    : IRequest<Result<IReadOnlyList<PlatformMetricsPoint>>>;

public sealed record PlatformMetricsPoint(DateOnly Day, long MrrCents, int ActiveCompanies, int Applications, int Hires);

public sealed class GetPlatformMetricsSeriesHandler(IAnalyticsRepository analytics)
    : IRequestHandler<GetPlatformMetricsSeriesQuery, Result<IReadOnlyList<PlatformMetricsPoint>>>
{
    public async Task<Result<IReadOnlyList<PlatformMetricsPoint>>> Handle(GetPlatformMetricsSeriesQuery query, CancellationToken ct)
        => Result.Success(await analytics.GetPlatformMetricsSeriesAsync(query.Days, ct));
}
