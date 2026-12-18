using FluentValidation;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Candidates;
using HireBridge.Domain.Candidates.Enums;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Candidates.Commands.UpdatePreferences;

public sealed record UpdatePreferencesCommand(
    Guid UserId,
    string? DesiredRole,
    string? DesiredSeniority,
    int? DesiredSalaryCents,
    Availability? Availability,
    bool WillingToRelocate) : IRequest<Result>;

public sealed class UpdatePreferencesHandler(
    ICandidateProfileRepository profiles,
    IUnitOfWork uow)
    : IRequestHandler<UpdatePreferencesCommand, Result>
{
    public async Task<Result> Handle(UpdatePreferencesCommand cmd, CancellationToken ct)
    {
        var profile = await profiles.GetByUserIdAsync(cmd.UserId, ct);
        if (profile is null)
        {
            profile = CandidateProfile.Create(cmd.UserId);
            await profiles.AddAsync(profile, ct);
        }
        profile.UpdatePreferences(cmd.DesiredRole, cmd.DesiredSeniority, cmd.DesiredSalaryCents, cmd.Availability, cmd.WillingToRelocate);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
