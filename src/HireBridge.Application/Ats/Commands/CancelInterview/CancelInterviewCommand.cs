using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Commands.CancelInterview;

public sealed record CancelInterviewCommand(Guid UserId, Guid InterviewId) : IRequest<Result>;

public sealed class CancelInterviewHandler(
    IInterviewRepository interviews,
    IMembershipService memberships,
    IUnitOfWork uow)
    : IRequestHandler<CancelInterviewCommand, Result>
{
    public async Task<Result> Handle(CancelInterviewCommand cmd, CancellationToken ct)
    {
        var interview = await interviews.GetByIdAsync(cmd.InterviewId, ct);
        if (interview is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, interview.CompanyId, CompanyRole.Recruiter, ct);
        var r = interview.Cancel();
        if (r.IsFailure) return r;
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
