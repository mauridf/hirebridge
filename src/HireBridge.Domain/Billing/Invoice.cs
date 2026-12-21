using HireBridge.Domain.Billing.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Billing;

public sealed class Invoice : Entity
{
    public Guid SubscriptionId { get; private set; }
    public string? ProviderInvoiceId { get; private set; }
    public InvoiceStatus Status { get; private set; } = InvoiceStatus.Pending;
    public int AmountCents { get; private set; }
    public string Currency { get; private set; } = "BRL";
    public DateOnly DueDate { get; private set; }
    public DateTime? PaidAt { get; private set; }
    public string? PdfUrl { get; private set; }
    public string? ExternalReference { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private Invoice() { }

    public static Invoice Create(Guid subscriptionId, int amountCents, DateOnly dueDate, string? externalReference = null)
    {
        return new Invoice
        {
            SubscriptionId = subscriptionId,
            AmountCents = amountCents,
            DueDate = dueDate,
            ExternalReference = externalReference
        };
    }

    public void MarkPaid(DateTime paidAt, string? providerInvoiceId = null)
    {
        Status = InvoiceStatus.Paid;
        PaidAt = paidAt;
        if (!string.IsNullOrWhiteSpace(providerInvoiceId)) ProviderInvoiceId = providerInvoiceId;
        UpdatedAt = DateTime.UtcNow;
    }

    public void MarkOverdue()
    {
        if (Status == InvoiceStatus.Pending) { Status = InvoiceStatus.Overdue; UpdatedAt = DateTime.UtcNow; }
    }

    public void MarkCanceled() { Status = InvoiceStatus.Canceled; UpdatedAt = DateTime.UtcNow; }
}
