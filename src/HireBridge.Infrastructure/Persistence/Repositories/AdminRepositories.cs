using HireBridge.Application.Admin.Abstractions;
using HireBridge.Domain.Admin;
using HireBridge.Domain.Admin.Enums;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class FeatureFlagRepository(HireBridgeDbContext db) : IFeatureFlagRepository
{
    public async Task<IReadOnlyList<FeatureFlag>> ListAsync(CancellationToken ct = default)
        => await db.FeatureFlags.OrderBy(f => f.Key).ToListAsync(ct);
    public Task<FeatureFlag?> GetByKeyAsync(string key, CancellationToken ct = default)
        => db.FeatureFlags.FirstOrDefaultAsync(f => f.Key == key, ct);
    public async Task AddAsync(FeatureFlag flag, CancellationToken ct = default)
        => await db.FeatureFlags.AddAsync(flag, ct);
}

public sealed class ModerationCaseRepository(HireBridgeDbContext db) : IModerationCaseRepository
{
    public Task<ModerationCase?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => db.ModerationCases.FirstOrDefaultAsync(m => m.Id == id, ct);
    public async Task<IReadOnlyList<ModerationCase>> ListAsync(string? status, CancellationToken ct = default)
    {
        var q = db.ModerationCases.AsQueryable();
        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<ModerationStatus>(status, true, out var s))
            q = q.Where(m => m.Status == s);
        return await q.OrderByDescending(m => m.CreatedAt).Take(200).ToListAsync(ct);
    }
    public async Task AddAsync(ModerationCase c, CancellationToken ct = default)
        => await db.ModerationCases.AddAsync(c, ct);
}

public sealed class LgpdRequestRepository(HireBridgeDbContext db) : ILgpdRequestRepository
{
    public Task<LgpdRequest?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => db.LgpdRequests.FirstOrDefaultAsync(r => r.Id == id, ct);
    public async Task<IReadOnlyList<LgpdRequest>> ListAsync(string? status, CancellationToken ct = default)
    {
        var q = db.LgpdRequests.AsQueryable();
        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<LgpdRequestStatus>(status, true, out var s))
            q = q.Where(r => r.Status == s);
        return await q.OrderBy(r => r.DueAt).Take(200).ToListAsync(ct);
    }
    public async Task AddAsync(LgpdRequest r, CancellationToken ct = default)
        => await db.LgpdRequests.AddAsync(r, ct);
}

public sealed class AuditLogRepository(HireBridgeDbContext db) : IAuditLogRepository
{
    public async Task<IReadOnlyList<AuditLog>> ListAsync(Guid? companyId, Guid? actorUserId, string? entityType, Guid? entityId, int page, int pageSize, CancellationToken ct = default)
    {
        var q = db.AuditLogs.AsQueryable();
        if (companyId.HasValue) q = q.Where(a => a.CompanyId == companyId);
        if (actorUserId.HasValue) q = q.Where(a => a.ActorUserId == actorUserId);
        if (!string.IsNullOrWhiteSpace(entityType)) q = q.Where(a => a.EntityType == entityType);
        if (entityId.HasValue) q = q.Where(a => a.EntityId == entityId);
        return await q.OrderByDescending(a => a.CreatedAt).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
    }
}
