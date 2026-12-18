using HireBridge.Domain.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Iam;

public sealed class SessionConfiguration : IEntityTypeConfiguration<Session>
{
    public void Configure(EntityTypeBuilder<Session> builder)
    {
        builder.ToTable("sessions", "iam");
        builder.HasKey(s => s.Id);

        builder.Property(s => s.Id).HasColumnName("id");
        builder.Property(s => s.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(s => s.RefreshTokenHash).HasColumnName("refresh_token_hash").IsRequired();
        builder.Property(s => s.UserAgent).HasColumnName("user_agent");
        builder.Property(s => s.Ip).HasColumnName("ip").HasColumnType("inet")
            .HasConversion(IpAddressValueConverter.Instance);
        builder.Property(s => s.CompanyId).HasColumnName("company_id");
        builder.Property(s => s.ExpiresAt).HasColumnName("expires_at").IsRequired();
        builder.Property(s => s.RevokedAt).HasColumnName("revoked_at");
        builder.Property(s => s.LastUsedAt).HasColumnName("last_used_at");
        builder.Property(s => s.CreatedAt).HasColumnName("created_at").IsRequired();

        builder.HasOne<User>().WithMany().HasForeignKey(s => s.UserId).OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(s => s.UserId).HasDatabaseName("ix_sessions_user")
            .HasFilter("revoked_at IS NULL");
        builder.HasIndex(s => s.ExpiresAt).HasDatabaseName("ix_sessions_expires");
    }
}
