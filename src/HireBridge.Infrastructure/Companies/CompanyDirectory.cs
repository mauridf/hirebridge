using HireBridge.Application.Common.Abstractions;
using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Companies;

public sealed class CompanyDirectory(HireBridgeDbContext db) : ICompanyDirectory
{
    public Task<bool> ExistsAsync(Guid companyId, CancellationToken ct = default)
        => db.Companies.AnyAsync(c => c.Id == companyId && c.DeletedAt == null, ct);

    public Task<string?> GetTradeNameAsync(Guid companyId, CancellationToken ct = default)
        => db.Companies.Where(c => c.Id == companyId).Select(c => c.TradeName).FirstOrDefaultAsync(ct);
}
