using HireBridge.Domain.Billing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Billing;

public sealed class CreditLedgerConfiguration : IEntityTypeConfiguration<CreditLedger>
{
    public void Configure(EntityTypeBuilder<CreditLedger> builder)
    {
        builder.ToTable("credit_ledger", "billing");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).HasColumnName("id");
        builder.Property(c => c.CompanyId).HasColumnName("company_id");
        builder.Property(c => c.UserId).HasColumnName("user_id");
        builder.Property(c => c.Delta).HasColumnName("delta").IsRequired();
        builder.Property(c => c.BalanceAfter).HasColumnName("balance_after").IsRequired();
        builder.Property(c => c.Reason).HasColumnName("reason").HasConversion<string>().IsRequired();
        builder.Property(c => c.ReferenceType).HasColumnName("reference_type");
        builder.Property(c => c.ReferenceId).HasColumnName("reference_id");
        builder.Property(c => c.ExpiresAt).HasColumnName("expires_at");
        builder.Property(c => c.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.HasIndex(c => new { c.CompanyId, c.CreatedAt }).HasDatabaseName("ix_credit_ledger_company");
        builder.HasIndex(c => new { c.UserId, c.CreatedAt }).HasDatabaseName("ix_credit_ledger_user");
    }
}
