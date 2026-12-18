using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Resumes.Commands.DeleteResume;

public sealed record DeleteResumeCommand(Guid UserId, Guid ResumeId) : IRequest<Result>;

public sealed class DeleteResumeHandler(ICandidateResumeRepository resumes, IUnitOfWork uow)
    : IRequestHandler<DeleteResumeCommand, Result>
{
    public async Task<Result> Handle(DeleteResumeCommand cmd, CancellationToken ct)
    {
        var resume = await resumes.GetByIdAsync(cmd.ResumeId, cmd.UserId, ct);
        if (resume is null) return Result.Failure(Error.NotFound());
        resumes.Remove(resume);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
