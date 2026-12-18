using FluentValidation;
using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Commands.RejectApplication;

public sealed record RejectApplicationCommand(Guid UserId, Guid ApplicationId, string Reason, string? ReasonCode) : IRequest<Result>;

public sealed class RejectApplicationValidator : AbstractValidator<RejectApplicationCommand>
{
    public RejectApplicationValidator() => RuleFor(x => x.Reason).NotEmpty().MaximumLength(1000);
}

public sealed class RejectApplicationHandler(
    IApplicationRepository applications,
    IMembershipService memberships,
    IUnitOfWork uow)
    : IRequestHandler<RejectApplicationCommand, Result>
{
    public async Task<Result> Handle(RejectApplicationCommand cmd, CancellationToken ct)
    {
        var app = await applications.GetByIdAsync(cmd.ApplicationId, ct);
        if (app is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, app.CompanyId, CompanyRole.Recruiter, ct);

        var r = app.Reject(cmd.Reason, cmd.ReasonCode, cmd.UserId);
        if (r.IsFailure) return r;
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
