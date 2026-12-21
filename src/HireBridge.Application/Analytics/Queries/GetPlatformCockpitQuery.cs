using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Analytics.Queries;

public sealed record GetPlatformCockpitQuery() : IRequest<Result<PlatformCockpitResponse>>;

public sealed record PlatformCockpitResponse(
    long MrrCents, long ArrCents, int ActiveCompanies, int TrialCompanies,
    int ActiveCandidates, int PublishedJobs, int Applications30d, int Hires30d,
    decimal ChurnRate, AiUsageSummary Ai, ModerationSummary Moderation, LgpdSummary Lgpd);

public sealed record AiUsageSummary(int Runs30d, decimal CostUsd, int Failures);
public sealed record ModerationSummary(int Open, int Resolved30d);
public sealed record LgpdSummary(int Pending, int Overdue);

public sealed class GetPlatformCockpitHandler(IAnalyticsRepository analytics)
    : IRequestHandler<GetPlatformCockpitQuery, Result<PlatformCockpitResponse>>
{
    public async Task<Result<PlatformCockpitResponse>> Handle(GetPlatformCockpitQuery query, CancellationToken ct)
        => Result.Success(await analytics.GetPlatformCockpitAsync(ct));
}
