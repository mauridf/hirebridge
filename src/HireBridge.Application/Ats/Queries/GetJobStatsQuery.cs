using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Ats;
using HireBridge.Domain.Ats.Enums;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Queries;

public sealed record GetJobStatsQuery(Guid UserId, Guid JobId) : IRequest<Result<JobStatsResponse>>;

public sealed record JobStatsResponse(
    Guid JobId,
    int TotalApplications,
    int NewApplications,
    int InReview,
    int Interviews,
    int Offers,
    int Hires,
    int Rejected,
    int Withdrawn,
    int SlaOverdue,
    IReadOnlyList<StageCount> ByStage,
    IReadOnlyList<SourceCount> BySource);

public sealed record StageCount(Guid StageId, string Name, int Count);
public sealed record SourceCount(string Source, int Count);

public sealed class GetJobStatsHandler(
    IJobRepository jobs,
    IApplicationRepository applications,
    IMembershipService memberships)
    : IRequestHandler<GetJobStatsQuery, Result<JobStatsResponse>>
{
    public async Task<Result<JobStatsResponse>> Handle(GetJobStatsQuery query, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(query.JobId, ct);
        if (job is null) return Result.Failure<JobStatsResponse>(Error.NotFound());
        await memberships.EnsureRoleAsync(query.UserId, job.CompanyId, CompanyRole.Viewer, ct);

        var apps = await applications.ListByJobAsync(query.JobId, null, null, ct);

        var byStage = job.Stages.OrderBy(s => s.SortOrder).Select(s => new StageCount(
            s.Id, s.Name, apps.Count(a => a.StageId == s.Id))).ToList();

        var bySource = apps.GroupBy(a => a.Source.ToString().ToLowerInvariant())
            .Select(g => new SourceCount(g.Key, g.Count())).ToList();

        return Result.Success(new JobStatsResponse(
            job.Id,
            apps.Count,
            apps.Count(a => a.Status == ApplicationStatus.Received),
            apps.Count(a => a.Status == ApplicationStatus.Screening),
            apps.Count(a => a.Status == ApplicationStatus.Interview),
            apps.Count(a => a.Status == ApplicationStatus.Offer),
            apps.Count(a => a.Status == ApplicationStatus.Hired),
            apps.Count(a => a.Status == ApplicationStatus.Rejected),
            apps.Count(a => a.Status == ApplicationStatus.Withdrawn),
            apps.Count(a => a.IsSlaOverdue()),
            byStage,
            bySource));
    }
}
