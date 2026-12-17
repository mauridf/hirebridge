using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Identity;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class EmailTokenRepository(HireBridgeDbContext db) : IEmailTokenRepository
{
    public Task<EmailToken?> GetValidAsync(Guid userId, EmailTokenKind kind, CancellationToken ct = default)
        => db.EmailTokens.FirstOrDefaultAsync(t => t.UserId == userId && t.Kind == kind && t.UsedAt == null && t.ExpiresAt > DateTime.UtcNow, ct);

    public Task<EmailToken?> GetByHashAsync(string hash, EmailTokenKind kind, CancellationToken ct = default)
        => db.EmailTokens.FirstOrDefaultAsync(t => t.TokenHash == hash && t.Kind == kind, ct);

    public async Task AddAsync(EmailToken token, CancellationToken ct = default)
        => await db.EmailTokens.AddAsync(token, ct);

    public void Remove(EmailToken token) => db.EmailTokens.Remove(token);
}
