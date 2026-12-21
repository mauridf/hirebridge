using HireBridge.Application.Common;
using HireBridge.Application.Notify.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Notify.Commands.MarkRead;

public sealed record MarkNotificationReadCommand(Guid UserId, Guid NotificationId) : IRequest<Result>;

public sealed class MarkNotificationReadHandler(INotificationRepository repo, IUnitOfWork uow)
    : IRequestHandler<MarkNotificationReadCommand, Result>
{
    public async Task<Result> Handle(MarkNotificationReadCommand cmd, CancellationToken ct)
    {
        var n = await repo.GetByIdAsync(cmd.NotificationId, ct);
        if (n is null || n.UserId != cmd.UserId) return Result.Failure(Error.NotFound());
        n.MarkRead();
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}

public sealed record MarkAllNotificationsReadCommand(Guid UserId) : IRequest<Result>;

public sealed class MarkAllNotificationsReadHandler(INotificationRepository repo, IUnitOfWork uow)
    : IRequestHandler<MarkAllNotificationsReadCommand, Result>
{
    public async Task<Result> Handle(MarkAllNotificationsReadCommand cmd, CancellationToken ct)
    {
        var items = await repo.ListByUserAsync(cmd.UserId, 1, 200, ct);
        foreach (var n in items) n.MarkRead();
        await uow.SaveChangesAsync(ct);
        return Result.Success();
    }
}
