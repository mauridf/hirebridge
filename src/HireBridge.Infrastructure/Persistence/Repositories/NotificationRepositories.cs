using HireBridge.Application.Notify.Abstractions;
using HireBridge.Domain.Notify;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class NotificationRepository(HireBridgeDbContext db) : INotificationRepository
{
    public async Task<IReadOnlyList<Notification>> ListByUserAsync(Guid userId, int page, int pageSize, CancellationToken ct = default)
        => await db.Notifications.Where(n => n.UserId == userId).OrderByDescending(n => n.CreatedAt).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);

    public Task<int> CountUnreadAsync(Guid userId, CancellationToken ct = default)
        => db.Notifications.CountAsync(n => n.UserId == userId && n.ReadAt == null, ct);

    public Task<Notification?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => db.Notifications.FirstOrDefaultAsync(n => n.Id == id, ct);

    public async Task AddAsync(Notification n, CancellationToken ct = default)
        => await db.Notifications.AddAsync(n, ct);
}

public sealed class NotificationPreferenceRepository(HireBridgeDbContext db) : INotificationPreferenceRepository
{
    public async Task<IReadOnlyList<NotificationPreference>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.NotificationPreferences.Where(p => p.UserId == userId).ToListAsync(ct);

    public Task<NotificationPreference?> GetAsync(Guid userId, string type, CancellationToken ct = default)
        => db.NotificationPreferences.FirstOrDefaultAsync(p => p.UserId == userId && p.Type == type, ct);

    public async Task AddAsync(NotificationPreference p, CancellationToken ct = default)
        => await db.NotificationPreferences.AddAsync(p, ct);
}

public sealed class EmailLogRepository(HireBridgeDbContext db) : IEmailLogRepository
{
    public async Task AddAsync(EmailLog log, CancellationToken ct = default)
        => await db.EmailLogs.AddAsync(log, ct);
}
