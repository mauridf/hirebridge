using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Queries;

public sealed record GetApplicationQuery(Guid UserId, Guid ApplicationId, bool IsCandidate) : IRequest<Result<ApplicationDetail>>;

public sealed record ApplicationDetail(
    Guid Id, Guid JobId, Guid CompanyId, Guid CandidateId, Guid? StageId, string Status, string Source,
    short? MatchScore, string? MatchBreakdownJson, string? RejectionReason, DateTime? RejectedAt,
    DateTime? WithdrawnAt, DateTime? HiredAt, DateTime AppliedAt, DateTime LastStageAt,
    IReadOnlyList<ApplicationEventDto> Events, IReadOnlyList<ApplicationNoteDto> Notes);

public sealed record ApplicationEventDto(string Type, string? FromStatus, string? ToStatus, Guid? FromStageId, Guid? ToStageId, Guid? ActorId, string? Note, DateTime CreatedAt);
public sealed record ApplicationNoteDto(Guid Id, Guid AuthorId, string Body, DateTime CreatedAt);

public sealed class GetApplicationHandler(IApplicationRepository applications, IMembershipService memberships)
    : IRequestHandler<GetApplicationQuery, Result<ApplicationDetail>>
{
    public async Task<Result<ApplicationDetail>> Handle(GetApplicationQuery query, CancellationToken ct)
    {
        HireBridge.Domain.Ats.Application? app;
        if (query.IsCandidate)
        {
            app = await applications.GetByIdForCandidateAsync(query.ApplicationId, query.UserId, ct);
        }
        else
        {
            app = await applications.GetByIdAsync(query.ApplicationId, ct);
            if (app is null) return Result.Failure<ApplicationDetail>(Error.NotFound());
            await memberships.EnsureRoleAsync(query.UserId, app.CompanyId, CompanyRole.Viewer, ct);
        }
        if (app is null) return Result.Failure<ApplicationDetail>(Error.NotFound());

        return Result.Success(new ApplicationDetail(
            app.Id, app.JobId, app.CompanyId, app.CandidateId, app.StageId,
            app.Status.ToString().ToLowerInvariant(), app.Source.ToString().ToLowerInvariant(),
            app.MatchScore, app.MatchBreakdownJson, app.RejectionReason, app.RejectedAt,
            app.WithdrawnAt, app.HiredAt, app.AppliedAt, app.LastStageAt,
            app.Events.Select(e => new ApplicationEventDto(e.Type, e.FromStatus, e.ToStatus, e.FromStageId, e.ToStageId, e.ActorId, e.Note, e.CreatedAt)).ToList(),
            app.Notes.Select(n => new ApplicationNoteDto(n.Id, n.AuthorId, n.Body, n.CreatedAt)).ToList()));
    }
}
