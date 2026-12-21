using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Admin.Commands.UserStatus;

public sealed record SetUserStatusCommand(Guid AdminUserId, Guid TargetUserId, string Status) : IRequest<Result>;

public sealed class SetUserStatusHandler(IUserRepository users, IUnitOfWork uow, HireBridge.Application.Admin.Abstractions.IAuditService audit)
    : IRequestHandler<SetUserStatusCommand, Result>
{
    public async Task<Result> Handle(SetUserStatusCommand cmd, CancellationToken ct)
    {
        var u = await users.GetByIdAsync(cmd.TargetUserId, ct);
        if (u is null) return Result.Failure(Error.NotFound());
        if (cmd.Status == "suspended") u.Suspend();
        else if (cmd.Status == "active") u.Activate();
        else return Result.Failure(Error.Validation("Status inválido.", "VALIDATION_ERROR"));
        await uow.SaveChangesAsync(ct);
        await audit.LogAsync(cmd.AdminUserId, "superadmin", null, "user.status_changed", "user", u.Id, null, cmd.Status, null, null, null, null, ct);
        return Result.Success();
    }
}
