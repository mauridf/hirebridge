using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Commands.MoveStage;

public sealed record MoveStageCommand(Guid UserId, Guid ApplicationId, Guid StageId, string? Note) : IRequest<Result>;

public sealed class MoveStageHandler(
    IApplicationRepository applications,
    IMembershipService memberships,
    IUnitOfWork uow)
    : IRequestHandler<MoveStageCommand, Result>
{
    public async Task<Result> Handle(MoveStageCommand cmd, CancellationToken ct)
    {
        var app = await applications.GetByIdAsync(cmd.ApplicationId, ct);
        if (app is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, app.CompanyId, CompanyRole.Recruiter, ct);

        var fromStatus = app.Status.ToString().ToLowerInvariant();
        app.MoveToStage(cmd.StageId, fromStatus, null, cmd.UserId, cmd.Note);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
