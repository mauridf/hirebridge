using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Jobs.Queries;

public sealed record GetJobStatsQuery(Guid UserId, Guid JobId) : IRequest<Result<JobStats>>;
public sealed record JobStats(long Views, long Applications, decimal Conversion);

public sealed class GetJobStatsHandler(IJobRepository jobs, IMembershipService memberships)
    : IRequestHandler<GetJobStatsQuery, Result<JobStats>>
{
    public async Task<Result<JobStats>> Handle(GetJobStatsQuery query, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(query.JobId, ct);
        if (job is null) return Result.Failure<JobStats>(Error.NotFound());
        var m = await memberships.GetActiveAsync(query.UserId, job.CompanyId, ct);
        if (m is null) return Result.Failure<JobStats>(Error.Forbidden("TENANT_FORBIDDEN", "Sem acesso."));

        var conversion = job.ViewsCount == 0 ? 0 : Math.Round((decimal)job.ApplicationsCount / job.ViewsCount * 100, 2);
        return Result.Success(new JobStats(job.ViewsCount, job.ApplicationsCount, conversion));
    }
}
