using HireBridge.Application.Common;

namespace HireBridge.Infrastructure.Persistence;

public sealed class UnitOfWork(HireBridgeDbContext db) : IUnitOfWork
{
    public Task<int> SaveChangesAsync(CancellationToken ct = default)
        => db.SaveChangesAsync(ct);
}
