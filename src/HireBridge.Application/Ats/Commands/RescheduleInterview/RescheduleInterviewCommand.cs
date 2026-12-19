using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Commands.RescheduleInterview;

public sealed record RescheduleInterviewCommand(Guid UserId, Guid InterviewId, DateTime ScheduledAt, int DurationMin, string? MeetingUrl) : IRequest<Result>;

public sealed class RescheduleInterviewHandler(
    IInterviewRepository interviews,
    IMembershipService memberships,
    IUnitOfWork uow)
    : IRequestHandler<RescheduleInterviewCommand, Result>
{
    public async Task<Result> Handle(RescheduleInterviewCommand cmd, CancellationToken ct)
    {
        var interview = await interviews.GetByIdAsync(cmd.InterviewId, ct);
        if (interview is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, interview.CompanyId, CompanyRole.Recruiter, ct);

        var r = interview.Reschedule(cmd.ScheduledAt, cmd.DurationMin, cmd.MeetingUrl);
        if (r.IsFailure) return r;
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
