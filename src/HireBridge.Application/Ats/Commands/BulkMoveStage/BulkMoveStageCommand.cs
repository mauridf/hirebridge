using FluentValidation;
using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Domain.Ats.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Commands.BulkMoveStage;

public sealed record BulkMoveStageCommand(Guid UserId, Guid JobId, List<Guid> ApplicationIds, Guid StageId, string? Note)
    : IRequest<Result<BulkMoveStageResponse>>;

public sealed record BulkMoveStageResponse(int Moved, int Skipped, List<Guid> SkippedIds);

public sealed class BulkMoveStageValidator : AbstractValidator<BulkMoveStageCommand>
{
    public BulkMoveStageValidator()
    {
        RuleFor(x => x.ApplicationIds).NotEmpty().WithMessage("Informe ao menos uma candidatura.");
        RuleFor(x => x.StageId).NotEmpty();
    }
}

public sealed class BulkMoveStageHandler(
    IJobRepository jobs,
    IApplicationRepository applications,
    IMembershipService memberships,
    IUnitOfWork uow)
    : IRequestHandler<BulkMoveStageCommand, Result<BulkMoveStageResponse>>
{
    public async Task<Result<BulkMoveStageResponse>> Handle(BulkMoveStageCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure<BulkMoveStageResponse>(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, job.CompanyId, CompanyRole.Recruiter, ct);

        var stage = job.Stages.FirstOrDefault(s => s.Id == cmd.StageId);
        if (stage is null) return Result.Failure<BulkMoveStageResponse>(Error.Validation("Etapa inválida.", "VALIDATION_ERROR"));

        var moved = 0;
        var skipped = new List<Guid>();

        foreach (var appId in cmd.ApplicationIds.Distinct())
        {
            var app = await applications.GetByIdAsync(appId, ct);
            if (app is null || app.JobId != cmd.JobId)
            {
                skipped.Add(appId);
                continue;
            }
            // Não move candidaturas encerradas
            if (app.Status is ApplicationStatus.Hired or ApplicationStatus.Rejected or ApplicationStatus.Withdrawn)
            {
                skipped.Add(appId);
                continue;
            }

            var fromStatus = app.Status.ToString().ToLowerInvariant();
            app.MoveToStage(cmd.StageId, stage.SlaDays, fromStatus, null, cmd.UserId, cmd.Note);
            moved++;
        }

        await uow.SaveChangesAsync(ct);
        return Result.Success(new BulkMoveStageResponse(moved, skipped.Count, skipped));
    }
}
