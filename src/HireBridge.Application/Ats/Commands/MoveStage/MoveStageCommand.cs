using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Application.Notify.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Commands.MoveStage;

public sealed record MoveStageCommand(Guid UserId, Guid ApplicationId, Guid StageId, string? Note) : IRequest<Result>;

public sealed class MoveStageHandler(
    IApplicationRepository applications,
    IJobRepository jobs,
    IMembershipService memberships,
    IAnalyticsEventService analytics,
    INotificationService notifications,
    IUnitOfWork uow)
    : IRequestHandler<MoveStageCommand, Result>
{
    public async Task<Result> Handle(MoveStageCommand cmd, CancellationToken ct)
    {
        var app = await applications.GetByIdAsync(cmd.ApplicationId, ct);
        if (app is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, app.CompanyId, CompanyRole.Recruiter, ct);

        var job = await jobs.GetByIdAsync(app.JobId, ct);
        var stage = job?.Stages.FirstOrDefault(s => s.Id == cmd.StageId);
        if (stage is null) return Result.Failure(Error.Validation("Etapa inválida para esta vaga.", "VALIDATION_ERROR"));

        var fromStatus = app.Status.ToString().ToLowerInvariant();
        app.MoveToStage(cmd.StageId, stage.SlaDays, fromStatus, null, cmd.UserId, cmd.Note);
        await uow.SaveChangesAsync(ct);

        await notifications.NotifyAsync(new NotificationRequest(
            app.CandidateId, "application.stage_changed", "Atualização na candidatura",
            $"Sua candidatura avançou para a etapa {stage.Name}.",
            $"/app/candidaturas/{app.Id}", null), ct);

        await analytics.TrackAsync(app.CompanyId, cmd.UserId, "application.stage_changed", "application", app.Id,
            new { from = fromStatus, to = cmd.StageId }, ct);

        return Result.Success();
    }
}
