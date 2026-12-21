using HireBridge.Application.Notify.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Notify.Queries;

public sealed record GetNotificationsQuery(Guid UserId, int Page, int PageSize) : IRequest<Result<NotificationsResponse>>;
public sealed record NotificationsResponse(IReadOnlyList<NotificationDto> Items, int UnreadCount, int Page, int PageSize);
public sealed record NotificationDto(Guid Id, string Type, string Title, string Body, string? ActionUrl, string? DataJson, string Channel, DateTime? ReadAt, DateTime CreatedAt);

public sealed class GetNotificationsHandler(INotificationRepository repo)
    : IRequestHandler<GetNotificationsQuery, Result<NotificationsResponse>>
{
    public async Task<Result<NotificationsResponse>> Handle(GetNotificationsQuery query, CancellationToken ct)
    {
        var items = await repo.ListByUserAsync(query.UserId, query.Page, query.PageSize, ct);
        var unread = await repo.CountUnreadAsync(query.UserId, ct);
        return Result.Success(new NotificationsResponse(
            items.Select(n => new NotificationDto(n.Id, n.Type, n.Title, n.Body, n.ActionUrl, n.DataJson, n.Channel.ToString().ToLowerInvariant(), n.ReadAt, n.CreatedAt)).ToList(),
            unread, query.Page, query.PageSize));
    }
}
