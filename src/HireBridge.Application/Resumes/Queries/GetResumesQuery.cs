using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Resumes.Queries;

public sealed record GetResumesQuery(Guid UserId) : IRequest<Result<IReadOnlyList<ResumeListItem>>>;

public sealed record ResumeListItem(
    Guid Id, string Name, string Template, Guid? TargetJobId, string Status,
    short? AtsScore, bool IsPrimary, DateTime CreatedAt, DateTime UpdatedAt);

public sealed class GetResumesHandler(ICandidateResumeRepository resumes)
    : IRequestHandler<GetResumesQuery, Result<IReadOnlyList<ResumeListItem>>>
{
    public async Task<Result<IReadOnlyList<ResumeListItem>>> Handle(GetResumesQuery query, CancellationToken ct)
    {
        var list = await resumes.ListByUserAsync(query.UserId, ct);
        return Result.Success<IReadOnlyList<ResumeListItem>>(list.Select(r => new ResumeListItem(
            r.Id, r.Name, r.Template, r.TargetJobId, r.Status.ToString().ToLowerInvariant(),
            r.AtsScore, r.IsPrimary, r.CreatedAt, r.UpdatedAt)).ToList());
    }
}
