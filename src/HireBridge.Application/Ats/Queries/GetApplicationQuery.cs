using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Queries;

public sealed record GetApplicationQuery(Guid UserId, Guid ApplicationId, bool IsCandidate) : IRequest<Result<ApplicationDetail>>;

public sealed record ApplicationDetail(
    Guid Id, Guid JobId, Guid CompanyId, Guid CandidateId, Guid? StageId, string Status, string Source,
    short? MatchScore, string? MatchBreakdownJson, string? RejectionReason, DateTime? RejectedAt,
    DateTime? WithdrawnAt, DateTime? HiredAt, DateTime AppliedAt, DateTime LastStageAt,
    IReadOnlyList<ApplicationEventDto> Events, IReadOnlyList<ApplicationNoteDto> Notes,
    string? CandidateName = null, string? CandidateEmail = null, string? CandidateHeadline = null,
    string? CandidateSummary = null, string? CandidateCity = null, string? CandidateState = null,
    string? JobTitle = null, Guid? ResumeId = null, string? ResumeName = null);

public sealed record ApplicationEventDto(string Type, string? FromStatus, string? ToStatus, Guid? FromStageId, Guid? ToStageId, Guid? ActorId, string? Note, DateTime CreatedAt);
public sealed record ApplicationNoteDto(Guid Id, Guid AuthorId, string Body, DateTime CreatedAt);

public sealed class GetApplicationHandler(
    IApplicationRepository applications,
    IMembershipService memberships,
    IUserRepository users,
    ICandidateProfileRepository profiles,
    IJobRepository jobs,
    ICandidateResumeRepository resumes)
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

        var candidate = await users.GetByIdAsync(app.CandidateId, ct);
        var profile = await profiles.GetByUserIdAsync(app.CandidateId, ct);
        var job = await jobs.GetByIdAsync(app.JobId, ct);
        var resume = app.ResumeId.HasValue ? await resumes.GetByIdAsync(app.ResumeId.Value, app.CandidateId, ct) : null;

        return Result.Success(new ApplicationDetail(
            app.Id, app.JobId, app.CompanyId, app.CandidateId, app.StageId,
            app.Status.ToString().ToLowerInvariant(), app.Source.ToString().ToLowerInvariant(),
            app.MatchScore, app.MatchBreakdownJson, app.RejectionReason, app.RejectedAt,
            app.WithdrawnAt, app.HiredAt, app.AppliedAt, app.LastStageAt,
            app.Events.Select(e => new ApplicationEventDto(e.Type, e.FromStatus, e.ToStatus, e.FromStageId, e.ToStageId, e.ActorId, e.Note, e.CreatedAt)).ToList(),
            app.Notes.Select(n => new ApplicationNoteDto(n.Id, n.AuthorId, n.Body, n.CreatedAt)).ToList(),
            CandidateName: candidate?.FullName,
            CandidateEmail: candidate?.Email,
            CandidateHeadline: profile?.Headline,
            CandidateSummary: profile?.Summary,
            CandidateCity: profile?.City,
            CandidateState: profile?.State,
            JobTitle: job?.Title,
            ResumeId: app.ResumeId,
            ResumeName: resume?.Name));
    }
}
