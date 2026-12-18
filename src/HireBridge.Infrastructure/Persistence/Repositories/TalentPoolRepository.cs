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
}
