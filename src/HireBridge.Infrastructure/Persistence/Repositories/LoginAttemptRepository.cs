using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Identity;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class LoginAttemptRepository(HireBridgeDbContext db) : ILoginAttemptRepository
{
    public async Task AddAsync(LoginAttempt attempt, CancellationToken ct = default)
        => await db.LoginAttempts.AddAsync(attempt, ct);

    public Task<int> CountRecentFailuresAsync(string email, TimeSpan window, CancellationToken ct = default)
    {
        var normalized = email.Trim().ToLowerInvariant();
        var since = DateTime.UtcNow - window;
        return db.LoginAttempts.CountAsync(a => a.Email == normalized && !a.Success && a.CreatedAt >= since, ct);
    }
}
