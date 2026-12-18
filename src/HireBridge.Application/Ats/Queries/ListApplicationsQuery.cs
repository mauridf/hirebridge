using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Queries;

public sealed record ListApplicationsQuery(Guid UserId, Guid JobId, string? Status, Guid? StageId) : IRequest<Result<IReadOnlyList<ApplicationListItem>>>;

public sealed record ApplicationListItem(Guid Id, Guid JobId, Guid CandidateId, Guid? StageId, string Status, short? MatchScore, DateTime AppliedAt);

public sealed class ListApplicationsHandler(IApplicationRepository applications, HireBridge.Application.Jobs.Abstractions.IJobRepository jobs, IMembershipService memberships)
    : IRequestHandler<ListApplicationsQuery, Result<IReadOnlyList<ApplicationListItem>>>
{
    public async Task<Result<IReadOnlyList<ApplicationListItem>>> Handle(ListApplicationsQuery query, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(query.JobId, ct);
        if (job is null) return Result.Failure<IReadOnlyList<ApplicationListItem>>(Error.NotFound());
        await memberships.EnsureRoleAsync(query.UserId, job.CompanyId, CompanyRole.Viewer, ct);

        var list = await applications.ListByJobAsync(query.JobId, query.Status, query.StageId, ct);
        return Result.Success<IReadOnlyList<ApplicationListItem>>(list.Select(a => new ApplicationListItem(
            a.Id, a.JobId, a.CandidateId, a.StageId, a.Status.ToString().ToLowerInvariant(), a.MatchScore, a.AppliedAt)).ToList());
    }
}
