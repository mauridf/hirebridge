using HireBridge.Domain.Billing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Billing;

public sealed class InvoiceConfiguration : IEntityTypeConfiguration<Invoice>
{
    public void Configure(EntityTypeBuilder<Invoice> builder)
    {
        builder.ToTable("invoices", "billing");
        builder.HasKey(i => i.Id);
        builder.Property(i => i.Id).HasColumnName("id");
        builder.Property(i => i.SubscriptionId).HasColumnName("subscription_id").IsRequired();
        builder.Property(i => i.ProviderInvoiceId).HasColumnName("provider_invoice_id");
        builder.Property(i => i.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(i => i.AmountCents).HasColumnName("amount_cents").IsRequired();
        builder.Property(i => i.Currency).HasColumnName("currency").IsRequired();
        builder.Property(i => i.DueDate).HasColumnName("due_date").IsRequired();
        builder.Property(i => i.PaidAt).HasColumnName("paid_at");
        builder.Property(i => i.PdfUrl).HasColumnName("pdf_url");
        builder.Property(i => i.ExternalReference).HasColumnName("external_reference");
        builder.Property(i => i.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(i => i.UpdatedAt).HasColumnName("updated_at").IsRequired();
        builder.HasIndex(i => i.SubscriptionId).HasDatabaseName("ix_invoices_subscription");
    }
}
