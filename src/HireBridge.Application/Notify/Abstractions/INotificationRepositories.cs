using HireBridge.Domain.Notify;

namespace HireBridge.Application.Notify.Abstractions;

public interface INotificationRepository
{
    Task<IReadOnlyList<Notification>> ListByUserAsync(Guid userId, int page, int pageSize, CancellationToken ct = default);
    Task<int> CountUnreadAsync(Guid userId, CancellationToken ct = default);
    Task<Notification?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task AddAsync(Notification n, CancellationToken ct = default);
}

public interface INotificationPreferenceRepository
{
    Task<IReadOnlyList<NotificationPreference>> ListByUserAsync(Guid userId, CancellationToken ct = default);
    Task<NotificationPreference?> GetAsync(Guid userId, string type, CancellationToken ct = default);
    Task AddAsync(NotificationPreference p, CancellationToken ct = default);
}

public interface IEmailLogRepository
{
    Task AddAsync(EmailLog log, CancellationToken ct = default);
}
