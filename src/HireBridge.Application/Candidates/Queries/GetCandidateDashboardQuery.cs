using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Candidates.Queries;

public sealed record GetCandidateDashboardQuery(Guid UserId) : IRequest<Result<CandidateDashboard>>;

public sealed record CandidateDashboard(
    short Completeness, short? AtsScore, int ApplicationsTotal, int ProfileViews,
    IReadOnlyList<object> RecommendedJobs, IReadOnlyList<object> UpcomingInterviews);

public sealed class GetCandidateDashboardHandler(
    ICandidateProfileRepository profiles,
    IApplicationRepository applications,
    IInterviewRepository interviews)
    : IRequestHandler<GetCandidateDashboardQuery, Result<CandidateDashboard>>
{
    public async Task<Result<CandidateDashboard>> Handle(GetCandidateDashboardQuery query, CancellationToken ct)
    {
        var profile = await profiles.GetByUserIdAsync(query.UserId, ct);
        if (profile is null) return Result.Failure<CandidateDashboard>(Error.NotFound());

        var apps = await applications.ListByCandidateAsync(query.UserId, ct);
        var upcoming = (await interviews.ListByCandidateAsync(query.UserId, ct))
            .Where(i => i.ScheduledAt >= DateTime.UtcNow && i.Status == Domain.Ats.Enums.InterviewStatus.Scheduled)
            .Take(5)
            .Select(i => (object)new { i.Id, i.Title, i.ScheduledAt })
            .ToList();

        return Result.Success(new CandidateDashboard(
            profile.Completeness, profile.AtsScore, apps.Count, 0, [], upcoming));
    }
}
