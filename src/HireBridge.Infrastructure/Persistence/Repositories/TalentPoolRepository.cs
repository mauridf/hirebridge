using HireBridge.Application.Ats.Abstractions;
using HireBridge.Domain.Ats;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class TalentPoolRepository(HireBridgeDbContext db) : ITalentPoolRepository
{
    public Task<TalentPoolEntry?> GetAsync(Guid companyId, Guid candidateId, CancellationToken ct = default)
        => db.TalentPoolEntries.FirstOrDefaultAsync(t => t.CompanyId == companyId && t.CandidateId == candidateId, ct);

    public async Task AddAsync(TalentPoolEntry entry, CancellationToken ct = default)
        => await db.TalentPoolEntries.AddAsync(entry, ct);

    public async Task<IReadOnlyList<TalentPoolEntry>> ListByCompanyAsync(Guid companyId, string? q, CancellationToken ct = default)
    {
        var query = db.TalentPoolEntries.Where(t => t.CompanyId == companyId);
        if (!string.IsNullOrWhiteSpace(q))
            query = query.Where(t => t.Notes != null && EF.Functions.ILike(t.Notes, $"%{q}%"));
        return await query.OrderByDescending(t => t.CreatedAt).ToListAsync(ct);
    }
}
