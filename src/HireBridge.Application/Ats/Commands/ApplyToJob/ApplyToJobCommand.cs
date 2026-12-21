using FluentValidation;
using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Application.Notify.Abstractions;
using HireBridge.Application.Notify.Common;
using HireBridge.Domain.Ats;
using HireBridge.Domain.Ats.Enums;
using HireBridge.Domain.Common;
using HireBridge.Domain.Content;
using HireBridge.Domain.Identity;
using MediatR;
using Applications = HireBridge.Domain.Ats.Application;

namespace HireBridge.Application.Ats.Commands.ApplyToJob;

public sealed record ApplyToJobCommand(
    Guid UserId,
    Guid JobId,
    Guid? ResumeId,
    string? CoverLetter,
    List<ApplicationAnswerInput>? Answers,
    bool ConsentApplication,
    bool ConsentTalentPool,
    string Source) : IRequest<Result<ApplyToJobResponse>>;

public sealed record ApplicationAnswerInput(Guid QuestionId, string AnswerJson);
public sealed record ApplyToJobResponse(Guid Id, Guid JobId, string Status, Guid? StageId, short? MatchScore, DateTime AppliedAt);

public sealed class ApplyToJobValidator : AbstractValidator<ApplyToJobCommand>
{
    public ApplyToJobValidator()
    {
        RuleFor(x => x.JobId).NotEmpty();
        RuleFor(x => x.ConsentApplication).Equal(true).WithMessage("É necessário consentir com o tratamento dos dados para a candidatura.");
    }
}

public sealed class ApplyToJobHandler(
    IJobRepository jobs,
    IApplicationRepository applications,
    ICandidateProfileRepository profiles,
    ICandidateResumeRepository resumes,
    ITalentPoolRepository talentPool,
    IUserRepository users,
    ICompanyRepository companies,
    IAnalyticsEventService analytics,
    INotificationService notifications,
    IUnitOfWork uow)
    : IRequestHandler<ApplyToJobCommand, Result<ApplyToJobResponse>>
{
    public async Task<Result<ApplyToJobResponse>> Handle(ApplyToJobCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure<ApplyToJobResponse>(Error.NotFound());

        if (!job.IsAcceptingApplications())
            return Result.Failure<ApplyToJobResponse>(Error.Validation("A vaga não está aceitando candidaturas.", "JOB_NOT_ACCEPTING_APPLICATIONS"));

        var profile = await profiles.GetByUserIdAsync(cmd.UserId, ct);
        if (profile is null || !profile.CanApply())
            return Result.Failure<ApplyToJobResponse>(Error.Validation("Complete seu perfil mínimo (40%) antes de se candidatar.", "PROFILE_INCOMPLETE"));

        if (await applications.ExistsAsync(cmd.JobId, cmd.UserId, ct))
            return Result.Failure<ApplyToJobResponse>(Error.Conflict("APPLICATION_DUPLICATE", "Você já se candidatou a esta vaga."));

        if (cmd.ResumeId.HasValue && await resumes.GetByIdAsync(cmd.ResumeId.Value, cmd.UserId, ct) is null)
            return Result.Failure<ApplyToJobResponse>(Error.NotFound());

        var stage = job.Stages.OrderBy(s => s.SortOrder).FirstOrDefault();

        var app = Applications.Create(
            job.Id, job.CompanyId, cmd.UserId, stage?.Id,
            ParseSource(cmd.Source), cmd.ResumeId, cmd.CoverLetter, null, null);

        if (cmd.Answers is not null)
        {
            foreach (var a in cmd.Answers)
                app.AddAnswer(a.QuestionId, a.AnswerJson);
        }

        await applications.AddAsync(app, ct);

        if (cmd.ConsentTalentPool)
        {
            var existing = await talentPool.GetAsync(job.CompanyId, cmd.UserId, ct);
            if (existing is null)
                await talentPool.AddAsync(TalentPoolEntry.Create(job.CompanyId, cmd.UserId, cmd.UserId, null, null), ct);
        }

        job.IncrementApplications();
        await uow.SaveChangesAsync(ct);

        var user = await users.GetByIdAsync(cmd.UserId, ct);
        var company = await companies.GetByIdAsync(job.CompanyId, ct);
        var companyName = company?.TradeName ?? company?.LegalName ?? "a empresa";

        // (a) Notificar o candidato
        if (user is not null)
        {
            await notifications.NotifyAsync(new NotificationRequest(
                cmd.UserId, "application.received", "Candidatura recebida",
                $"Sua candidatura para {job.Title} foi recebida.",
                $"/app/candidaturas/{app.Id}", null, user.Email,
                EmailTemplates.ApplicationReceived(user.FullName, job.Title, companyName).ToEmailTemplate("application_received")), ct);
        }

        // (b) Notificar a empresa (dono/recruiter) — simplificado: notificar o createdBy da vaga
        await notifications.NotifyAsync(new NotificationRequest(
            job.CreatedBy, "application.new", "Nova candidatura",
            $"Nova candidatura para {job.Title}.",
            $"/empresa/candidaturas/{app.Id}", null), ct);

        await analytics.TrackAsync(job.CompanyId, cmd.UserId, "application.created", "application", app.Id,
            new { jobId = job.Id, source = cmd.Source }, ct);

        return Result.Success(new ApplyToJobResponse(app.Id, app.JobId, app.Status.ToString().ToLowerInvariant(), app.StageId, app.MatchScore, app.AppliedAt));
    }

    private static ApplicationSource ParseSource(string? source)
        => Enum.TryParse<ApplicationSource>(source, true, out var s) ? s : ApplicationSource.Direct;
}
