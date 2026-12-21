using HireBridge.Domain.Common;

namespace HireBridge.Domain.Billing;

public sealed class Coupon : Entity
{
    public string Code { get; private set; } = default!;
    public string DiscountType { get; private set; } = "percent";
    public int DiscountValue { get; private set; }
    public int? MaxRedemptions { get; private set; }
    public int Redemptions { get; private set; }
    public DateTime? ValidFrom { get; private set; }
    public DateTime? ValidUntil { get; private set; }
    public bool IsActive { get; private set; } = true;

    private Coupon() { }

    public static Coupon Create(string code, string discountType, int discountValue, int? maxRedemptions, DateTime? validFrom, DateTime? validUntil)
        => new() { Code = code.Trim().ToUpperInvariant(), DiscountType = discountType, DiscountValue = discountValue, MaxRedemptions = maxRedemptions, ValidFrom = validFrom, ValidUntil = validUntil };

    public bool IsValid(DateTime now)
        => IsActive && (ValidFrom is null || ValidFrom <= now) && (ValidUntil is null || ValidUntil >= now)
           && (!MaxRedemptions.HasValue || Redemptions < MaxRedemptions.Value);

    public void Redeem() { Redemptions++; }
}
