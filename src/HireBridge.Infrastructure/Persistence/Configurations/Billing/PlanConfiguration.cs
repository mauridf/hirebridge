using HireBridge.Domain.Billing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Billing;

public sealed class PlanConfiguration : IEntityTypeConfiguration<Plan>
{
    public void Configure(EntityTypeBuilder<Plan> builder)
    {
        builder.ToTable("plans", "billing");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).HasColumnName("id");
        builder.Property(p => p.Code).HasColumnName("code").IsRequired();
        builder.Property(p => p.Audience).HasColumnName("audience").HasConversion<string>().IsRequired();
        builder.Property(p => p.Name).HasColumnName("name").IsRequired();
        builder.Property(p => p.Description).HasColumnName("description");
        builder.Property(p => p.PriceMonthCents).HasColumnName("price_month_cents").IsRequired();
        builder.Property(p => p.PriceYearCents).HasColumnName("price_year_cents").IsRequired();
        builder.Property(p => p.Currency).HasColumnName("currency").IsRequired();
        builder.Property(p => p.LimitsJson).HasColumnName("limits").HasColumnType("jsonb").IsRequired();
        builder.Property(p => p.FeaturesJson).HasColumnName("features").HasColumnType("jsonb").IsRequired();
        builder.Property(p => p.IsActive).HasColumnName("is_active").IsRequired();
        builder.Property(p => p.SortOrder).HasColumnName("sort_order").IsRequired();
        builder.Property(p => p.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(p => p.UpdatedAt).HasColumnName("updated_at").IsRequired();
        builder.HasIndex(p => p.Code).IsUnique().HasDatabaseName("ux_plans_code");
    }
}
