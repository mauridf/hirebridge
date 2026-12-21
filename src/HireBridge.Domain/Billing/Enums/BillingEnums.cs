namespace HireBridge.Domain.Billing.Enums;

public enum PlanAudience
{
    Company = 0,
    Candidate = 1
}

public enum SubscriptionStatus
{
    Trialing = 0,
    Active = 1,
    PastDue = 2,
    Canceled = 3,
    Paused = 4,
    Expired = 5
}

public enum InvoiceStatus
{
    Pending = 0,
    Paid = 1,
    Overdue = 2,
    Canceled = 3,
    Refunded = 4
}

public enum CreditReason
{
    Purchase = 0,
    Consumption = 1,
    Grant = 2,
    Expiration = 3,
    Refund = 4
}
