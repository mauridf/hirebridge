using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Identity;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class SessionRepository(HireBridgeDbContext db) : ISessionRepository
{
    public Task<Session?> GetByRefreshTokenHashAsync(string hash, CancellationToken ct = default)
        => db.Sessions.FirstOrDefaultAsync(s => s.RefreshTokenHash == hash, ct);

    public async Task<IReadOnlyList<Session>> GetActiveByUserIdAsync(Guid userId, CancellationToken ct = default)
        => await db.Sessions
            .Where(s => s.UserId == userId && s.RevokedAt == null && s.ExpiresAt > DateTime.UtcNow)
            .OrderByDescending(s => s.CreatedAt)
            .ToListAsync(ct);

    public async Task AddAsync(Session session, CancellationToken ct = default)
        => await db.Sessions.AddAsync(session, ct);

    public void Remove(Session session) => db.Sessions.Remove(session);
}
