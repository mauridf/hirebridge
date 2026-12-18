using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Candidates;
using HireBridge.Domain.Candidates.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Candidates.Commands.SetVisibility;

public sealed record SetVisibilityCommand(Guid UserId, CandidateVisibility Visibility) : IRequest<Result>;

public sealed class SetVisibilityHandler(ICandidateProfileRepository profiles, IUnitOfWork uow)
    : IRequestHandler<SetVisibilityCommand, Result>
{
    public async Task<Result> Handle(SetVisibilityCommand cmd, CancellationToken ct)
    {
        var profile = await profiles.GetByUserIdAsync(cmd.UserId, ct);
        if (profile is null) return Result.Failure(Error.NotFound());
        profile.SetVisibility(cmd.Visibility);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
