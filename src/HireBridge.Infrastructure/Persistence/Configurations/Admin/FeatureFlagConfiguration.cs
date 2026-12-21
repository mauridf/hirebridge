using HireBridge.Domain.Admin;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Admin;

public sealed class FeatureFlagConfiguration : IEntityTypeConfiguration<FeatureFlag>
{
    public void Configure(EntityTypeBuilder<FeatureFlag> builder)
    {
        builder.ToTable("feature_flags", "admin");
        builder.HasKey(f => f.Id);
        builder.Property(f => f.Id).HasColumnName("id");
        builder.Property(f => f.Key).HasColumnName("key").IsRequired();
        builder.Property(f => f.Description).HasColumnName("description");
        builder.Property(f => f.IsEnabled).HasColumnName("is_enabled").IsRequired();
        builder.Property(f => f.RolloutPercent).HasColumnName("rollout_percent").IsRequired();
        builder.Property(f => f.AudienceJson).HasColumnName("audience").HasColumnType("jsonb").IsRequired();
        builder.Property(f => f.UpdatedBy).HasColumnName("updated_by");
        builder.Property(f => f.UpdatedAt).HasColumnName("updated_at").IsRequired();
        builder.HasIndex(f => f.Key).IsUnique().HasDatabaseName("ux_feature_flags_key");
    }
}
