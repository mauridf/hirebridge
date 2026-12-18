using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Companies;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class CompanyMembershipRepository(HireBridgeDbContext db) : ICompanyMembershipRepository
{
    public Task<CompanyMembership?> GetAsync(Guid userId, Guid companyId, CancellationToken ct = default)
        => db.CompanyMemberships.FirstOrDefaultAsync(m => m.UserId == userId && m.CompanyId == companyId, ct);

    public async Task<IReadOnlyList<CompanyMembership>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.CompanyMemberships.Where(m => m.UserId == userId && m.Status == "active").ToListAsync(ct);

    public async Task<IReadOnlyList<CompanyMembership>> ListByCompanyAsync(Guid companyId, CancellationToken ct = default)
        => await db.CompanyMemberships.Where(m => m.CompanyId == companyId).ToListAsync(ct);

    public async Task AddAsync(CompanyMembership membership, CancellationToken ct = default)
        => await db.CompanyMemberships.AddAsync(membership, ct);

    public void Remove(CompanyMembership membership) => db.CompanyMemberships.Remove(membership);
}
