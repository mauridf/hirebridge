using HireBridge.Application.Content.Abstractions;
using HireBridge.Domain.Content;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class CandidatePageRepository(HireBridgeDbContext db) : ICandidatePageRepository
{
    public Task<CandidatePage?> GetByUserAsync(Guid userId, CancellationToken ct = default)
        => db.CandidatePages.FirstOrDefaultAsync(p => p.UserId == userId, ct);

    public Task<CandidatePage?> GetBySlugAsync(string slug, CancellationToken ct = default)
        => db.CandidatePages.FirstOrDefaultAsync(p => p.Slug == slug.ToLowerInvariant(), ct);

    public async Task AddAsync(CandidatePage page, CancellationToken ct = default)
        => await db.CandidatePages.AddAsync(page, ct);
}
