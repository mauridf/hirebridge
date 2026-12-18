using HireBridge.Domain.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Iam;

public sealed class ConsentConfiguration : IEntityTypeConfiguration<Consent>
{
    public void Configure(EntityTypeBuilder<Consent> builder)
    {
        builder.ToTable("consents", "iam");
        builder.HasKey(c => c.Id);

        builder.Property(c => c.Id).HasColumnName("id").ValueGeneratedOnAdd();
        builder.Property(c => c.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(c => c.Type).HasColumnName("type").HasConversion<string>().IsRequired();
        builder.Property(c => c.Version).HasColumnName("version").IsRequired();
        builder.Property(c => c.Granted).HasColumnName("granted").IsRequired();
        builder.Property(c => c.Ip).HasColumnName("ip").HasColumnType("inet")
            .HasConversion(IpAddressValueConverter.Instance);
        builder.Property(c => c.UserAgent).HasColumnName("user_agent");
        builder.Property(c => c.CreatedAt).HasColumnName("created_at").IsRequired();

        builder.HasOne<User>().WithMany().HasForeignKey(c => c.UserId).OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(c => new { c.UserId, c.Type, c.CreatedAt }).HasDatabaseName("ix_consents_user_type")
            .IsDescending(false, false, true);
    }
}
