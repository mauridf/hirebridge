using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Commands.HireApplication;

public sealed record HireApplicationCommand(Guid UserId, Guid ApplicationId) : IRequest<Result>;

public sealed class HireApplicationHandler(
    IApplicationRepository applications,
    IMembershipService memberships,
    IUnitOfWork uow)
    : IRequestHandler<HireApplicationCommand, Result>
{
    public async Task<Result> Handle(HireApplicationCommand cmd, CancellationToken ct)
    {
        var app = await applications.GetByIdAsync(cmd.ApplicationId, ct);
        if (app is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, app.CompanyId, CompanyRole.Recruiter, ct);
        var r = app.Hire(cmd.UserId);
        if (r.IsFailure) return r;
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
