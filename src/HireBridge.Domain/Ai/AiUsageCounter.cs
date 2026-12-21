using HireBridge.Domain.Ai.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Ai;

/// <summary>
/// Contador de uso de IA por escopo (empresa/usuário), período e feature.
/// Alinhado a ai.ai_usage_counters.
/// </summary>
public sealed class AiUsageCounter : Entity
{
    public string ScopeType { get; private set; } = default!; // company | user
    public Guid ScopeId { get; private set; }
    public DateOnly Period { get; private set; }
    public AiFeature Feature { get; private set; }
    public int Used { get; private set; }
    public int? LimitValue { get; private set; }
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private AiUsageCounter() { }

    public static AiUsageCounter Create(string scopeType, Guid scopeId, DateOnly period, AiFeature feature, int limitValue)
        => new() { ScopeType = scopeType, ScopeId = scopeId, Period = period, Feature = feature, Used = 0, LimitValue = limitValue };

    public bool CanUse() => !LimitValue.HasValue || Used < LimitValue.Value;

    public void Increment()
    {
        Used++;
        UpdatedAt = DateTime.UtcNow;
    }
}
