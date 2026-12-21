using HireBridge.Domain.Billing.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Billing;

/// <summary>
/// Assinatura. Alinhado a billing.subscriptions.
/// Escopo: company_id (B2B) OU user_id (B2C), nunca ambos.
/// </summary>
public sealed class Subscription : AggregateRoot
{
    public Guid? CompanyId { get; private set; }
    public Guid? UserId { get; private set; }
    public Guid PlanId { get; private set; }
    public SubscriptionStatus Status { get; private set; } = SubscriptionStatus.Trialing;
    public string Provider { get; private set; } = "asaas";
    public string? ProviderCustomerId { get; private set; }
    public string? ProviderSubscriptionId { get; private set; }
    public DateTime? TrialEndsAt { get; private set; }
    public DateTime? CurrentPeriodStart { get; private set; }
    public DateTime? CurrentPeriodEnd { get; private set; }
    public bool CancelAtPeriodEnd { get; private set; }
    public DateTime? CanceledAt { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private Subscription() { }

    public static Subscription CreateForCompany(Guid companyId, Guid planId, DateTime trialEndsAt, string provider = "asaas")
    {
        return new Subscription
        {
            CompanyId = companyId,
            PlanId = planId,
            Status = SubscriptionStatus.Trialing,
            Provider = provider,
            TrialEndsAt = trialEndsAt,
            CurrentPeriodStart = DateTime.UtcNow,
            CurrentPeriodEnd = trialEndsAt
        };
    }

    public static Subscription CreateForCandidate(Guid userId, Guid planId, string provider = "asaas")
    {
        return new Subscription
        {
            UserId = userId,
            PlanId = planId,
            Status = SubscriptionStatus.Active,
            Provider = provider,
            CurrentPeriodStart = DateTime.UtcNow,
            CurrentPeriodEnd = DateTime.UtcNow.AddMonths(1)
        };
    }

    public void Activate(DateTime periodStart, DateTime periodEnd, string? providerSubscriptionId = null)
    {
        Status = SubscriptionStatus.Active;
        CurrentPeriodStart = periodStart;
        CurrentPeriodEnd = periodEnd;
        if (!string.IsNullOrWhiteSpace(providerSubscriptionId)) ProviderSubscriptionId = providerSubscriptionId;
        TrialEndsAt = null;
        UpdatedAt = DateTime.UtcNow;
    }

    public void MarkPastDue()
    {
        if (Status is SubscriptionStatus.Active or SubscriptionStatus.Trialing)
        {
            Status = SubscriptionStatus.PastDue;
            UpdatedAt = DateTime.UtcNow;
        }
    }

    public void CancelAtEnd()
    {
        CancelAtPeriodEnd = true;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Reactivate()
    {
        CancelAtPeriodEnd = false;
        if (Status == SubscriptionStatus.Canceled) Status = SubscriptionStatus.Active;
        UpdatedAt = DateTime.UtcNow;
    }

    public void CancelNow()
    {
        Status = SubscriptionStatus.Canceled;
        CanceledAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public void MarkExpired()
    {
        Status = SubscriptionStatus.Expired;
        UpdatedAt = DateTime.UtcNow;
    }

    public bool IsActiveOrTrialing() => Status is SubscriptionStatus.Active or SubscriptionStatus.Trialing or SubscriptionStatus.PastDue;
}
