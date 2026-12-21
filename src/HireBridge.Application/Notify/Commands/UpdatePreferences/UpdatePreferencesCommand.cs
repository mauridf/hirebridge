using HireBridge.Application.Common;
using HireBridge.Application.Notify.Abstractions;
using HireBridge.Domain.Notify;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Notify.Commands.UpdatePreferences;

public sealed record UpdateNotificationPreferencesCommand(Guid UserId, List<PreferenceInput> Preferences) : IRequest<Result>;
public sealed record PreferenceInput(string Type, bool InApp, bool Email, bool Digest);

public sealed class UpdateNotificationPreferencesHandler(INotificationPreferenceRepository repo, IUnitOfWork uow)
    : IRequestHandler<UpdateNotificationPreferencesCommand, Result>
{
    public async Task<Result> Handle(UpdateNotificationPreferencesCommand cmd, CancellationToken ct)
    {
        foreach (var p in cmd.Preferences)
        {
            var existing = await repo.GetAsync(cmd.UserId, p.Type, ct);
            if (existing is null)
                await repo.AddAsync(NotificationPreference.Create(cmd.UserId, p.Type, p.InApp, p.Email, p.Digest), ct);
            else
                existing.Update(p.InApp, p.Email, p.Digest);
        }
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
