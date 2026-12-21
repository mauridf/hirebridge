using HireBridge.Domain.Billing.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Billing;

/// <summary>
/// Plano. Alinhado a billing.plans.
/// </summary>
public sealed class Plan : Entity
{
    public string Code { get; private set; } = default!;
    public PlanAudience Audience { get; private set; }
    public string Name { get; private set; } = default!;
    public string? Description { get; private set; }
    public int PriceMonthCents { get; private set; }
    public int PriceYearCents { get; private set; }
    public string Currency { get; private set; } = "BRL";
    public string LimitsJson { get; private set; } = "{}";
    public string FeaturesJson { get; private set; } = "[]";
    public bool IsActive { get; private set; } = true;
    public int SortOrder { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private Plan() { }

    public static Plan Create(string code, PlanAudience audience, string name, string? description,
        int priceMonthCents, int priceYearCents, string limitsJson, string featuresJson, int sortOrder)
    {
        return new Plan
        {
            Code = code.Trim().ToLowerInvariant(),
            Audience = audience,
            Name = name.Trim(),
            Description = description,
            PriceMonthCents = priceMonthCents,
            PriceYearCents = priceYearCents,
            LimitsJson = string.IsNullOrWhiteSpace(limitsJson) ? "{}" : limitsJson,
            FeaturesJson = string.IsNullOrWhiteSpace(featuresJson) ? "[]" : featuresJson,
            SortOrder = sortOrder
        };
    }

    public void Update(string name, string? description, int priceMonthCents, int priceYearCents,
        string limitsJson, string featuresJson, bool isActive, int sortOrder)
    {
        Name = name.Trim();
        Description = description;
        PriceMonthCents = priceMonthCents;
        PriceYearCents = priceYearCents;
        LimitsJson = limitsJson;
        FeaturesJson = featuresJson;
        IsActive = isActive;
        SortOrder = sortOrder;
        UpdatedAt = DateTime.UtcNow;
    }
}
