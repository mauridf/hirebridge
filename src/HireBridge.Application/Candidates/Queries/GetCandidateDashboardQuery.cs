using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Content.Abstractions;
using HireBridge.Application.Matching.Queries;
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
    IInterviewRepository interviews,
    ICandidatePageRepository pages,
    ISender sender)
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

        // Visualizações do perfil público (0 se ainda não existir página).
        var page = await pages.GetByUserAsync(query.UserId, ct);
        var profileViews = (int)Math.Min(page?.ViewsCount ?? 0, int.MaxValue);

        // Top 4 vagas recomendadas a partir do matching do candidato.
        IReadOnlyList<object> recommended = [];
        var matchesResult = await sender.Send(new GetCandidateMatchesQuery(query.UserId), ct);
        if (matchesResult.IsSuccess)
        {
            recommended = matchesResult.Value
                .OrderByDescending(m => m.Score)
                .Take(4)
                .Select(m => (object)new
                {
                    jobId = m.JobId,
                    title = m.JobTitle,
                    companyName = m.CompanyName,
                    score = m.Score
                })
                .ToList();
        }

        return Result.Success(new CandidateDashboard(
            profile.Completeness, profile.AtsScore, apps.Count, profileViews, recommended, upcoming));
    }
}
