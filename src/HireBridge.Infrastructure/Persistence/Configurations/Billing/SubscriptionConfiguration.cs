using HireBridge.Domain.Billing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Billing;

public sealed class SubscriptionConfiguration : IEntityTypeConfiguration<Subscription>
{
    public void Configure(EntityTypeBuilder<Subscription> builder)
    {
        builder.ToTable("subscriptions", "billing");
        builder.HasKey(s => s.Id);
        builder.Property(s => s.Id).HasColumnName("id");
        builder.Property(s => s.CompanyId).HasColumnName("company_id");
        builder.Property(s => s.UserId).HasColumnName("user_id");
        builder.Property(s => s.PlanId).HasColumnName("plan_id").IsRequired();
        builder.Property(s => s.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(s => s.Provider).HasColumnName("provider").IsRequired();
        builder.Property(s => s.ProviderCustomerId).HasColumnName("provider_customer_id");
        builder.Property(s => s.ProviderSubscriptionId).HasColumnName("provider_subscription_id");
        builder.Property(s => s.TrialEndsAt).HasColumnName("trial_ends_at");
        builder.Property(s => s.CurrentPeriodStart).HasColumnName("current_period_start");
        builder.Property(s => s.CurrentPeriodEnd).HasColumnName("current_period_end");
        builder.Property(s => s.CancelAtPeriodEnd).HasColumnName("cancel_at_period_end").IsRequired();
        builder.Property(s => s.CanceledAt).HasColumnName("canceled_at");
        builder.Property(s => s.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(s => s.UpdatedAt).HasColumnName("updated_at").IsRequired();

        builder.HasIndex(s => s.CompanyId).HasDatabaseName("ux_subscriptions_company_active")
            .IsUnique().HasFilter("company_id IS NOT NULL AND status IN ('Trialing','Active','PastDue')");
        builder.HasIndex(s => s.UserId).HasDatabaseName("ux_subscriptions_user_active")
            .IsUnique().HasFilter("user_id IS NOT NULL AND status IN ('Trialing','Active','PastDue')");
        builder.Ignore(s => s.DomainEvents);
    }
}
