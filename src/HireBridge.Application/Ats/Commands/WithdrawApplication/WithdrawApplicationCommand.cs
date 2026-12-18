using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ats.Commands.WithdrawApplication;

public sealed record WithdrawApplicationCommand(Guid UserId, Guid ApplicationId) : IRequest<Result>;

public sealed class WithdrawApplicationHandler(IApplicationRepository applications, IUnitOfWork uow)
    : IRequestHandler<WithdrawApplicationCommand, Result>
{
    public async Task<Result> Handle(WithdrawApplicationCommand cmd, CancellationToken ct)
    {
        var app = await applications.GetByIdForCandidateAsync(cmd.ApplicationId, cmd.UserId, ct);
        if (app is null) return Result.Failure(Error.NotFound());
        var r = app.Withdraw();
        if (r.IsFailure) return r;
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
