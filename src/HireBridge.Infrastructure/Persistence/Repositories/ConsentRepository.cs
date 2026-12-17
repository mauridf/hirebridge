using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Identity;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class ConsentRepository(HireBridgeDbContext db) : IConsentRepository
{
    public async Task AddAsync(Consent consent, CancellationToken ct = default)
        => await db.Consents.AddAsync(consent, ct);

    public async Task<IReadOnlyList<Consent>> GetByUserIdAsync(Guid userId, CancellationToken ct = default)
        => await db.Consents.Where(c => c.UserId == userId).OrderByDescending(c => c.CreatedAt).ToListAsync(ct);
}
