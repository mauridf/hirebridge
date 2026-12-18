using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Domain.Candidates;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Candidates.Commands.SetCandidatePreference;

public sealed record SetCandidatePreferenceCommand(
    Guid UserId,
    string[] DesiredTitles,
    string[] DesiredLocations,
    string[] DesiredWorkModels,
    string[] DesiredContracts,
    string[] DesiredIndustries,
    int? MinSalaryCents,
    string? Availability,
    bool Relocate) : IRequest<Result>;

public sealed class SetCandidatePreferenceHandler(
    ICandidatePreferenceRepository prefs,
    IUnitOfWork uow)
    : IRequestHandler<SetCandidatePreferenceCommand, Result>
{
    public async Task<Result> Handle(SetCandidatePreferenceCommand cmd, CancellationToken ct)
    {
        var pref = await prefs.GetByUserIdAsync(cmd.UserId, ct);
        if (pref is null)
        {
            pref = CandidatePreference.Create(cmd.UserId);
            await prefs.AddAsync(pref, ct);
        }
        pref.Update(cmd.DesiredTitles, cmd.DesiredLocations, cmd.DesiredWorkModels,
            cmd.DesiredContracts, cmd.DesiredIndustries, cmd.MinSalaryCents, cmd.Availability, cmd.Relocate);
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
