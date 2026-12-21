using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Analytics.Queries;

public sealed record GetCompanyDashboardQuery(Guid UserId, Guid CompanyId, DateOnly? From, DateOnly? To)
    : IRequest<Result<CompanyDashboardResponse>>;

public sealed record CompanyDashboardResponse(
    DateRange Period,
    JobCounts Jobs,
    ApplicationCounts Applications,
    IReadOnlyList<FunnelStage> Funnel,
    IReadOnlyList<SourceCount> Sources,
    decimal? TimeToHireDays,
    LandingPageMetrics LandingPage,
    AiCreditsMetrics AiCredits);

public sealed record DateRange(string From, string To);
public sealed record JobCounts(int Active, int Paused, int Closed);
public sealed record ApplicationCounts(int Total, int New, int InReview);
public sealed record FunnelStage(string Stage, int Count, decimal Conversion);
public sealed record SourceCount(string Source, int Count);
public sealed record LandingPageMetrics(int Views, int Clicks, decimal Conversion);
public sealed record AiCreditsMetrics(int Used, int Limit);

public sealed class GetCompanyDashboardHandler(
    IAnalyticsRepository analytics,
    IMembershipService memberships)
    : IRequestHandler<GetCompanyDashboardQuery, Result<CompanyDashboardResponse>>
{
    public async Task<Result<CompanyDashboardResponse>> Handle(GetCompanyDashboardQuery query, CancellationToken ct)
    {
        var m = await memberships.GetActiveAsync(query.UserId, query.CompanyId, ct);
        if (m is null) return Result.Failure<CompanyDashboardResponse>(Error.Forbidden("TENANT_FORBIDDEN", "Sem acesso."));

        var to = query.To ?? DateOnly.FromDateTime(DateTime.UtcNow);
        var from = query.From ?? to.AddDays(-30);

        var data = await analytics.GetCompanyDashboardAsync(query.CompanyId, from, to, ct);
        return Result.Success(data);
    }
}
