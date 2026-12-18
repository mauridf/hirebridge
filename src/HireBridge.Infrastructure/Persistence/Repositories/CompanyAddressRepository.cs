using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Companies;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class CompanyAddressRepository(HireBridgeDbContext db) : ICompanyAddressRepository
{
    public async Task<IReadOnlyList<CompanyAddress>> ListByCompanyAsync(Guid companyId, CancellationToken ct = default)
        => await db.CompanyAddresses.Where(a => a.CompanyId == companyId).OrderByDescending(a => a.IsPrimary).ToListAsync(ct);

    public Task<CompanyAddress?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => db.CompanyAddresses.FirstOrDefaultAsync(a => a.Id == id, ct);

    public async Task AddAsync(CompanyAddress address, CancellationToken ct = default)
        => await db.CompanyAddresses.AddAsync(address, ct);

    public void Remove(CompanyAddress address) => db.CompanyAddresses.Remove(address);
}
