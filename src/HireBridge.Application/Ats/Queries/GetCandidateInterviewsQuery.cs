using HireBridge.Application.Ats.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ats.Queries;

public sealed record GetCandidateInterviewsQuery(Guid UserId) : IRequest<Result<IReadOnlyList<InterviewListItem>>>;

public sealed class GetCandidateInterviewsHandler(IInterviewRepository interviews)
    : IRequestHandler<GetCandidateInterviewsQuery, Result<IReadOnlyList<InterviewListItem>>>
{
    public async Task<Result<IReadOnlyList<InterviewListItem>>> Handle(GetCandidateInterviewsQuery query, CancellationToken ct)
    {
        var list = await interviews.ListByCandidateAsync(query.UserId, ct);
        return Result.Success<IReadOnlyList<InterviewListItem>>(list.Select(i => new InterviewListItem(
            i.Id, i.ApplicationId, i.Title, i.ScheduledAt, i.DurationMin,
            i.Modality.ToString().ToLowerInvariant(), i.Status.ToString().ToLowerInvariant())).ToList());
    }
}
