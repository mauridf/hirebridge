using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Queries;

public sealed record GetInterviewQuery(Guid UserId, Guid InterviewId, bool IsCandidate = false) : IRequest<Result<InterviewDetail>>;

public sealed record InterviewDetail(
    Guid Id, Guid ApplicationId, string Title, string Kind, DateTime ScheduledAt, int DurationMin,
    string Modality, string? Location, string? MeetingUrl, string Status,
    IReadOnlyList<InterviewFeedbackDto> Feedbacks);

public sealed record InterviewFeedbackDto(Guid Id, Guid InterviewerId, string ScorecardJson, string? Recommendation, string? Notes, DateTime? SubmittedAt);

public sealed class GetInterviewHandler(IInterviewRepository interviews, IMembershipService memberships)
    : IRequestHandler<GetInterviewQuery, Result<InterviewDetail>>
{
    public async Task<Result<InterviewDetail>> Handle(GetInterviewQuery query, CancellationToken ct)
    {
        var interview = await interviews.GetByIdAsync(query.InterviewId, ct);
        if (interview is null) return Result.Failure<InterviewDetail>(Error.NotFound());
        if (!query.IsCandidate)
            await memberships.EnsureRoleAsync(query.UserId, interview.CompanyId, CompanyRole.Viewer, ct);

        return Result.Success(new InterviewDetail(
            interview.Id, interview.ApplicationId, interview.Title, interview.Kind.ToString().ToLowerInvariant(),
            interview.ScheduledAt, interview.DurationMin, interview.Modality.ToString().ToLowerInvariant(),
            interview.Location, interview.MeetingUrl, interview.Status.ToString().ToLowerInvariant(),
            interview.Feedbacks.Select(f => new InterviewFeedbackDto(f.Id, f.InterviewerId, f.ScorecardJson, f.Recommendation, f.Notes, f.SubmittedAt)).ToList()));
    }
}
