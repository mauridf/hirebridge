using HireBridge.Domain.Identity;
using HireBridge.Domain.Identity.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Iam;

public sealed class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("users", "iam");

        builder.HasKey(u => u.Id);

        builder.Property(u => u.Id).HasColumnName("id");
        builder.Property(u => u.Email).HasColumnName("email").HasColumnType("citext").IsRequired();
        builder.Property(u => u.PasswordHash).HasColumnName("password_hash").IsRequired();
        builder.Property(u => u.FullName).HasColumnName("full_name").IsRequired();
        builder.Property(u => u.PhoneE164).HasColumnName("phone_e164");
        builder.Property(u => u.AvatarUrl).HasColumnName("avatar_url");
        builder.Property(u => u.Locale).HasColumnName("locale").HasDefaultValue("pt-BR").IsRequired();
        builder.Property(u => u.Timezone).HasColumnName("timezone").HasDefaultValue("America/Sao_Paulo").IsRequired();
        builder.Property(u => u.Status).HasColumnName("status")
            .HasConversion<string>()
            .HasDefaultValue(UserStatus.PendingVerification)
            .IsRequired();
        builder.Property(u => u.IsSuperAdmin).HasColumnName("is_superadmin").HasDefaultValue(false);
        builder.Property(u => u.EmailVerifiedAt).HasColumnName("email_verified_at");
        builder.Property(u => u.MfaEnabled).HasColumnName("mfa_enabled").HasDefaultValue(false);
        builder.Property(u => u.MfaSecretEncrypted).HasColumnName("mfa_secret_enc");
        builder.Property(u => u.FailedLoginCount).HasColumnName("failed_login_count").HasDefaultValue(0);
        builder.Property(u => u.LockedUntil).HasColumnName("locked_until");
        builder.Property(u => u.LastLoginAt).HasColumnName("last_login_at");
        builder.Property(u => u.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(u => u.UpdatedAt).HasColumnName("updated_at").IsRequired();
        builder.Property(u => u.DeletedAt).HasColumnName("deleted_at");

        builder.HasIndex(u => u.Email).IsUnique().HasDatabaseName("ux_users_email");
        builder.HasIndex(u => u.Status).HasDatabaseName("ix_users_status")
            .HasFilter("deleted_at IS NULL");
        builder.HasIndex(u => u.Id).HasDatabaseName("ix_users_superadmin")
            .HasFilter("is_superadmin = true");

        builder.Ignore(u => u.DomainEvents);
    }
}
