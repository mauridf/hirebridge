using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Jobs;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class SkillRepository(HireBridgeDbContext db) : ISkillRepository
{
    public async Task<IReadOnlyList<Skill>> SearchAsync(string? q, CancellationToken ct = default)
    {
        var query = db.Skills.AsQueryable();
        if (!string.IsNullOrWhiteSpace(q))
            query = query.Where(s => EF.Functions.ILike(s.Name, $"%{q}%") || s.Aliases.Any(a => EF.Functions.ILike(a, $"%{q}%")));
        return await query.OrderBy(s => s.Name).Take(50).ToListAsync(ct);
    }

    public Task<Skill?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => db.Skills.FirstOrDefaultAsync(s => s.Id == id, ct);

    public async Task AddAsync(Skill skill, CancellationToken ct = default)
        => await db.Skills.AddAsync(skill, ct);

    public Task<bool> SlugExistsAsync(string slug, CancellationToken ct = default)
        => db.Skills.AnyAsync(s => s.Slug == slug.ToLowerInvariant(), ct);
}
