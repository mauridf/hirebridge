using FluentValidation;
using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Application.Notify.Abstractions;
using HireBridge.Domain.Ats;
using HireBridge.Domain.Ats.Enums;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Domain.Jobs;
using MediatR;

namespace HireBridge.Application.Ats.Commands.ScheduleInterview;

public sealed record ScheduleInterviewCommand(
    Guid UserId, Guid ApplicationId, string Title, string Kind,
    DateTime ScheduledAt, int DurationMin, string Modality,
    string? Location, string? MeetingUrl, List<Guid> InterviewerIds) : IRequest<Result<ScheduleInterviewResponse>>;

public sealed record ScheduleInterviewResponse(Guid Id, DateTime ScheduledAt, int DurationMin, string Status);

public sealed class ScheduleInterviewValidator : AbstractValidator<ScheduleInterviewCommand>
{
    public ScheduleInterviewValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.DurationMin).InclusiveBetween(15, 480);
        RuleFor(x => x.ScheduledAt).GreaterThan(DateTime.UtcNow).WithMessage("A entrevista deve ser agendada para o futuro.");
    }
}

public sealed class ScheduleInterviewHandler(
    IApplicationRepository applications,
    IInterviewRepository interviews,
    IJobRepository jobs,
    IMembershipService memberships,
    IAnalyticsEventService analytics,
    INotificationService notifications,
    IUnitOfWork uow)
    : IRequestHandler<ScheduleInterviewCommand, Result<ScheduleInterviewResponse>>
{
    public async Task<Result<ScheduleInterviewResponse>> Handle(ScheduleInterviewCommand cmd, CancellationToken ct)
    {
        var app = await applications.GetByIdAsync(cmd.ApplicationId, ct);
        if (app is null) return Result.Failure<ScheduleInterviewResponse>(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, app.CompanyId, CompanyRole.Recruiter, ct);

        var kind = Enum.TryParse<InterviewKind>(cmd.Kind, true, out var k) ? k : InterviewKind.Technical;
        var modality = Enum.TryParse<InterviewModality>(cmd.Modality, true, out var m) ? m : InterviewModality.Remote;

        var interview = Interview.Create(cmd.ApplicationId, app.CompanyId, cmd.Title, kind,
            cmd.ScheduledAt, cmd.DurationMin, modality, cmd.Location, cmd.MeetingUrl, cmd.UserId);

        await interviews.AddAsync(interview, ct);
        await uow.SaveChangesAsync(ct);

        var job = await jobs.GetByIdAsync(app.JobId, ct);
        await notifications.NotifyAsync(new NotificationRequest(
            app.CandidateId, "interview.scheduled", "Entrevista agendada",
            $"Entrevista para {job?.Title ?? "a vaga"} em {interview.ScheduledAt:dd/MM/yyyy HH:mm}.",
            $"/app/entrevistas", null), ct);

        await analytics.TrackAsync(app.CompanyId, cmd.UserId, "interview.scheduled", "interview", interview.Id,
            new { interviewId = interview.Id, scheduledAt = interview.ScheduledAt }, ct);

        return Result.Success(new ScheduleInterviewResponse(interview.Id, interview.ScheduledAt, interview.DurationMin, interview.Status.ToString().ToLowerInvariant()));
    }
}
