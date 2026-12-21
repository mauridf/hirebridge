using FluentValidation;
using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Application.Notify.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Domain.Jobs;
using HireBridge.Domain.Notify;
using MediatR;

namespace HireBridge.Application.Ats.Commands.RejectApplication;

public sealed record RejectApplicationCommand(Guid UserId, Guid ApplicationId, string Reason, string? ReasonCode) : IRequest<Result>;

public sealed class RejectApplicationValidator : AbstractValidator<RejectApplicationCommand>
{
    public RejectApplicationValidator() => RuleFor(x => x.Reason).NotEmpty().MaximumLength(1000);
}

public sealed class RejectApplicationHandler(
    IApplicationRepository applications,
    IJobRepository jobs,
    IMembershipService memberships,
    INotificationService notifications,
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

        var job = await jobs.GetByIdAsync(app.JobId, ct);
        await notifications.NotifyAsync(new NotificationRequest(
            app.CandidateId, "application.rejected", "Retorno sobre sua candidatura",
            $"Sua candidatura para {job?.Title ?? "a vaga"} não avançou.",
            $"/app/candidaturas/{app.Id}", null), ct);

        return Result.Success();
    }
}
