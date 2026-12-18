using HireBridge.Application.Content.Abstractions;
using HireBridge.Domain.Content;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class CompanyPageRepository(HireBridgeDbContext db) : ICompanyPageRepository
{
    public Task<CompanyPage?> GetByCompanyAsync(Guid companyId, CancellationToken ct = default)
        => db.CompanyPages.FirstOrDefaultAsync(p => p.CompanyId == companyId, ct);

    public Task<CompanyPage?> GetBySlugAsync(string slug, CancellationToken ct = default)
        => db.CompanyPages.FirstOrDefaultAsync(p => p.Slug == slug.ToLowerInvariant(), ct);

    public async Task AddAsync(CompanyPage page, CancellationToken ct = default)
        => await db.CompanyPages.AddAsync(page, ct);

    public async Task<int> NextVersionAsync(Guid pageId, CancellationToken ct = default)
    {
        var max = await db.PageVersions.Where(v => v.PageId == pageId).MaxAsync(v => (int?)v.Version, ct) ?? 0;
        return max + 1;
    }

    public async Task AddVersionAsync(PageVersion version, CancellationToken ct = default)
        => await db.PageVersions.AddAsync(version, ct);

    public async Task<IReadOnlyList<PageVersion>> ListVersionsAsync(Guid pageId, CancellationToken ct = default)
        => await db.PageVersions.Where(v => v.PageId == pageId).OrderByDescending(v => v.Version).ToListAsync(ct);
}
