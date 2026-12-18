using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Candidates.Queries;

public sealed record GetCandidateDashboardQuery(Guid UserId) : IRequest<Result<CandidateDashboard>>;

public sealed record CandidateDashboard(
    short Completeness, short? AtsScore, int ApplicationsTotal, int ProfileViews,
    IReadOnlyList<object> RecommendedJobs, IReadOnlyList<object> UpcomingInterviews);

public sealed class GetCandidateDashboardHandler(
    ICandidateProfileRepository profiles)
    : IRequestHandler<GetCandidateDashboardQuery, Result<CandidateDashboard>>
{
    public async Task<Result<CandidateDashboard>> Handle(GetCandidateDashboardQuery query, CancellationToken ct)
    {
        var profile = await profiles.GetByUserIdAsync(query.UserId, ct);
        if (profile is null) return Result.Failure<CandidateDashboard>(Error.NotFound());
        // Dados reais de candidaturas/entrevistas virão nas E13/E15; por ora, zeros.
        return Result.Success(new CandidateDashboard(profile.Completeness, profile.AtsScore, 0, 0, [], []));
    }
}
