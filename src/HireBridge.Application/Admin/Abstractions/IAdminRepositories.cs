using HireBridge.Domain.Admin;

namespace HireBridge.Application.Admin.Abstractions;

public interface IFeatureFlagRepository
{
    Task<IReadOnlyList<FeatureFlag>> ListAsync(CancellationToken ct = default);
    Task<FeatureFlag?> GetByKeyAsync(string key, CancellationToken ct = default);
    Task AddAsync(FeatureFlag flag, CancellationToken ct = default);
}

public interface IModerationCaseRepository
{
    Task<ModerationCase?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<ModerationCase>> ListAsync(string? status, CancellationToken ct = default);
    Task AddAsync(ModerationCase c, CancellationToken ct = default);
}

public interface ILgpdRequestRepository
{
    Task<LgpdRequest?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<LgpdRequest>> ListAsync(string? status, CancellationToken ct = default);
    Task AddAsync(LgpdRequest r, CancellationToken ct = default);
}

public interface IAuditLogRepository
{
    Task<IReadOnlyList<AuditLog>> ListAsync(Guid? companyId, Guid? actorUserId, string? entityType, Guid? entityId, int page, int pageSize, CancellationToken ct = default);
}
