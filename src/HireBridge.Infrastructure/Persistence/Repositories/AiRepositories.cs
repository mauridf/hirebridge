using HireBridge.Application.Ai.Abstractions;
using HireBridge.Domain.Ai;
using HireBridge.Domain.Ai.Enums;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class AiRunRepository(HireBridgeDbContext db) : IAiRunRepository
{
    public async Task AddAsync(AiRun run, CancellationToken ct = default)
        => await db.AiRuns.AddAsync(run, ct);
}

public sealed class AiArtifactRepository(HireBridgeDbContext db) : IAiArtifactRepository
{
    public Task<AiArtifact?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => db.AiArtifacts.FirstOrDefaultAsync(a => a.Id == id, ct);

    public async Task AddAsync(AiArtifact artifact, CancellationToken ct = default)
        => await db.AiArtifacts.AddAsync(artifact, ct);
}

public sealed class AiUsageCounterRepository(HireBridgeDbContext db) : IAiUsageCounterRepository
{
    public Task<AiUsageCounter?> GetAsync(string scopeType, Guid scopeId, DateOnly period, AiFeature feature, CancellationToken ct = default)
        => db.AiUsageCounters.FirstOrDefaultAsync(c => c.ScopeType == scopeType && c.ScopeId == scopeId && c.Period == period && c.Feature == feature, ct);

    public async Task AddAsync(AiUsageCounter counter, CancellationToken ct = default)
        => await db.AiUsageCounters.AddAsync(counter, ct);
}
