using HireBridge.Domain.Admin;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Admin;

public sealed class PlatformSettingConfiguration : IEntityTypeConfiguration<PlatformSetting>
{
    public void Configure(EntityTypeBuilder<PlatformSetting> builder)
    {
        builder.ToTable("platform_settings", "admin");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).HasColumnName("id");
        builder.Property(p => p.Key).HasColumnName("key").IsRequired();
        builder.Property(p => p.ValueJson).HasColumnName("value").HasColumnType("jsonb").IsRequired();
        builder.Property(p => p.Description).HasColumnName("description");
        builder.Property(p => p.UpdatedBy).HasColumnName("updated_by");
        builder.Property(p => p.UpdatedAt).HasColumnName("updated_at").IsRequired();
        builder.HasIndex(p => p.Key).IsUnique().HasDatabaseName("ux_platform_settings_key");
    }
}
