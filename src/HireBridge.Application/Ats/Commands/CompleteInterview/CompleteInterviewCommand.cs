using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Commands.CompleteInterview;

public sealed record CompleteInterviewCommand(Guid UserId, Guid InterviewId) : IRequest<Result>;

public sealed class CompleteInterviewHandler(
    IInterviewRepository interviews,
    IMembershipService memberships,
    IUnitOfWork uow)
    : IRequestHandler<CompleteInterviewCommand, Result>
{
    public async Task<Result> Handle(CompleteInterviewCommand cmd, CancellationToken ct)
    {
        var interview = await interviews.GetByIdAsync(cmd.InterviewId, ct);
        if (interview is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, interview.CompanyId, CompanyRole.Recruiter, ct);
        var r = interview.Complete();
        if (r.IsFailure) return r;
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
