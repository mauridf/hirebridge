using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Commands.SubmitInterviewFeedback;

public sealed record SubmitInterviewFeedbackCommand(
    Guid UserId, Guid InterviewId, string ScorecardJson, string? Recommendation, string? Notes) : IRequest<Result>;

public sealed class SubmitInterviewFeedbackHandler(
    IInterviewRepository interviews,
    IMembershipService memberships,
    IUnitOfWork uow)
    : IRequestHandler<SubmitInterviewFeedbackCommand, Result>
{
    public async Task<Result> Handle(SubmitInterviewFeedbackCommand cmd, CancellationToken ct)
    {
        var interview = await interviews.GetByIdAsync(cmd.InterviewId, ct);
        if (interview is null) return Result.Failure(Error.NotFound());
        await memberships.EnsureRoleAsync(cmd.UserId, interview.CompanyId, CompanyRole.Recruiter, ct);

        interview.AddFeedback(cmd.UserId, cmd.ScorecardJson, cmd.Recommendation, cmd.Notes);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
