using HireBridge.Domain.Ai;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Ai;

public sealed class AiUsageCounterConfiguration : IEntityTypeConfiguration<AiUsageCounter>
{
    public void Configure(EntityTypeBuilder<AiUsageCounter> builder)
    {
        builder.ToTable("ai_usage_counters", "ai");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).HasColumnName("id");
        builder.Property(c => c.ScopeType).HasColumnName("scope_type").IsRequired();
        builder.Property(c => c.ScopeId).HasColumnName("scope_id").IsRequired();
        builder.Property(c => c.Period).HasColumnName("period").IsRequired();
        builder.Property(c => c.Feature).HasColumnName("feature").HasConversion<string>().IsRequired();
        builder.Property(c => c.Used).HasColumnName("used").IsRequired();
        builder.Property(c => c.LimitValue).HasColumnName("limit_value");
        builder.Property(c => c.UpdatedAt).HasColumnName("updated_at").IsRequired();

        builder.HasIndex(c => new { c.ScopeType, c.ScopeId, c.Period, c.Feature })
            .IsUnique().HasDatabaseName("ux_ai_usage_scope_period_feature");
    }
}
