using HireBridge.Domain.Ai;
using HireBridge.Domain.Ai.Enums;

namespace HireBridge.Application.Ai.Abstractions;

public interface IAiRunRepository
{
    Task AddAsync(AiRun run, CancellationToken ct = default);
}

public interface IAiArtifactRepository
{
    Task<AiArtifact?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task AddAsync(AiArtifact artifact, CancellationToken ct = default);
}

public interface IAiUsageCounterRepository
{
    Task<AiUsageCounter?> GetAsync(string scopeType, Guid scopeId, DateOnly period, AiFeature feature, CancellationToken ct = default);
    Task AddAsync(AiUsageCounter counter, CancellationToken ct = default);
}
