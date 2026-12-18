using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Companies;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class CompanyRepository(HireBridgeDbContext db) : ICompanyRepository
{
    public Task<HireBridge.Domain.Companies.Company?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => db.Companies.FirstOrDefaultAsync(c => c.Id == id && c.DeletedAt == null, ct);

    public Task<HireBridge.Domain.Companies.Company?> GetBySlugAsync(string slug, CancellationToken ct = default)
        => db.Companies.FirstOrDefaultAsync(c => c.Slug == slug.ToLowerInvariant() && c.DeletedAt == null, ct);

    public Task<bool> SlugExistsAsync(string slug, CancellationToken ct = default)
        => db.Companies.AnyAsync(c => c.Slug == slug.ToLowerInvariant(), ct);

    public Task<bool> CnpjExistsAsync(string cnpj, CancellationToken ct = default)
        => db.Companies.AnyAsync(c => c.Cnpj == cnpj, ct);

    public async Task AddAsync(HireBridge.Domain.Companies.Company company, CancellationToken ct = default)
        => await db.Companies.AddAsync(company, ct);

    public async Task<IReadOnlyList<HireBridge.Domain.Companies.Company>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.Companies
            .Where(c => db.CompanyMemberships.Any(m => m.CompanyId == c.Id && m.UserId == userId && m.Status == "active"))
            .OrderBy(c => c.TradeName)
            .ToListAsync(ct);
}
