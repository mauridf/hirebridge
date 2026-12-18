using HireBridge.Domain.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Iam;

public sealed class LoginAttemptConfiguration : IEntityTypeConfiguration<LoginAttempt>
{
    public void Configure(EntityTypeBuilder<LoginAttempt> builder)
    {
        builder.ToTable("login_attempts", "iam");
        builder.HasKey(a => a.Id);

        builder.Property(a => a.Id).HasColumnName("id").ValueGeneratedOnAdd();
        builder.Property(a => a.Email).HasColumnName("email").HasColumnType("citext").IsRequired();
        builder.Property(a => a.Ip).HasColumnName("ip").HasColumnType("inet")
            .HasConversion(IpAddressValueConverter.Instance);
        builder.Property(a => a.Success).HasColumnName("success").IsRequired();
        builder.Property(a => a.Reason).HasColumnName("reason");
        builder.Property(a => a.CreatedAt).HasColumnName("created_at").IsRequired();

        builder.HasIndex(a => new { a.Email, a.CreatedAt }).HasDatabaseName("ix_login_attempts_email_time")
            .IsDescending(false, true);
    }
}
