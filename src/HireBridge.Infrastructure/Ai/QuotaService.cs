using HireBridge.Application.Ai.Abstractions;
using HireBridge.Domain.Ai;
using HireBridge.Domain.Ai.Enums;
using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Ai;

public sealed class QuotaService(HireBridgeDbContext db) : IQuotaService
{
    // Limites por plano (IA_E_MATCHING seção 11.3). Simplificado: defaults por escopo.
    private static readonly Dictionary<string, int> DefaultLimits = new()
    {
        ["company"] = 50,   // Free tier
        ["user"] = 20       // Candidato Free
    };

    public async Task<bool> CanUseAsync(Guid? companyId, Guid? userId, AiFeature feature, CancellationToken ct = default)
    {
        var (scopeType, scopeId) = ResolveScope(companyId, userId);
        if (scopeId == Guid.Empty) return false;

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var counter = await db.AiUsageCounters.FirstOrDefaultAsync(
            c => c.ScopeType == scopeType && c.ScopeId == scopeId && c.Period == today && c.Feature == feature, ct);

        if (counter is null) return true; // ainda não consumiu nada hoje
        return counter.CanUse();
    }

    public async Task ConsumeAsync(Guid? companyId, Guid? userId, AiFeature feature, CancellationToken ct = default)
    {
        var (scopeType, scopeId) = ResolveScope(companyId, userId);
        if (scopeId == Guid.Empty) return;

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var counter = await db.AiUsageCounters.FirstOrDefaultAsync(
            c => c.ScopeType == scopeType && c.ScopeId == scopeId && c.Period == today && c.Feature == feature, ct);

        if (counter is null)
        {
            counter = AiUsageCounter.Create(scopeType, scopeId, today, feature, DefaultLimits[scopeType]);
            await db.AiUsageCounters.AddAsync(counter, ct);
        }
        counter.Increment();
        await db.SaveChangesAsync(ct);
    }

    public async Task<int> GetRemainingAsync(Guid? companyId, Guid? userId, AiFeature feature, CancellationToken ct = default)
    {
        var (scopeType, scopeId) = ResolveScope(companyId, userId);
        if (scopeId == Guid.Empty) return 0;

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var counter = await db.AiUsageCounters.FirstOrDefaultAsync(
            c => c.ScopeType == scopeType && c.ScopeId == scopeId && c.Period == today && c.Feature == feature, ct);

        var limit = DefaultLimits[scopeType];
        var used = counter?.Used ?? 0;
        return Math.Max(0, limit - used);
    }

    private static (string ScopeType, Guid ScopeId) ResolveScope(Guid? companyId, Guid? userId)
    {
        if (companyId.HasValue && companyId.Value != Guid.Empty) return ("company", companyId.Value);
        if (userId.HasValue && userId.Value != Guid.Empty) return ("user", userId.Value);
        return ("user", Guid.Empty);
    }
}
