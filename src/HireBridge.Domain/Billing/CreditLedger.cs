using HireBridge.Domain.Billing.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Billing;

public sealed class CreditLedger : Entity
{
    public Guid? CompanyId { get; private set; }
    public Guid? UserId { get; private set; }
    public int Delta { get; private set; }
    public int BalanceAfter { get; private set; }
    public CreditReason Reason { get; private set; }
    public string? ReferenceType { get; private set; }
    public Guid? ReferenceId { get; private set; }
    public DateTime? ExpiresAt { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;

    private CreditLedger() { }

    public static CreditLedger Create(Guid? companyId, Guid? userId, int delta, int balanceAfter,
        CreditReason reason, string? referenceType = null, Guid? referenceId = null, DateTime? expiresAt = null)
    {
        return new CreditLedger
        {
            CompanyId = companyId,
            UserId = userId,
            Delta = delta,
            BalanceAfter = balanceAfter,
            Reason = reason,
            ReferenceType = referenceType,
            ReferenceId = referenceId,
            ExpiresAt = expiresAt
        };
    }
}
