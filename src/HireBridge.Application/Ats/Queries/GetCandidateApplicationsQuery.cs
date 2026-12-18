using HireBridge.Application.Ats.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ats.Queries;

public sealed record GetCandidateApplicationsQuery(Guid UserId) : IRequest<Result<IReadOnlyList<ApplicationListItem>>>;

public sealed class GetCandidateApplicationsHandler(IApplicationRepository applications)
    : IRequestHandler<GetCandidateApplicationsQuery, Result<IReadOnlyList<ApplicationListItem>>>
{
    public async Task<Result<IReadOnlyList<ApplicationListItem>>> Handle(GetCandidateApplicationsQuery query, CancellationToken ct)
    {
        var list = await applications.ListByCandidateAsync(query.UserId, ct);
        return Result.Success<IReadOnlyList<ApplicationListItem>>(list.Select(a => new ApplicationListItem(
            a.Id, a.JobId, a.CandidateId, a.StageId, a.Status.ToString().ToLowerInvariant(), a.MatchScore, a.AppliedAt)).ToList());
    }
}
