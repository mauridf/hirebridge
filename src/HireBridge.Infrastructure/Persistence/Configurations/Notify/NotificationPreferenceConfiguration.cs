using HireBridge.Domain.Notify;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Notify;

public sealed class NotificationPreferenceConfiguration : IEntityTypeConfiguration<NotificationPreference>
{
    public void Configure(EntityTypeBuilder<NotificationPreference> builder)
    {
        builder.ToTable("notification_preferences", "notify");
        builder.HasKey(p => new { p.UserId, p.Type });
        builder.Property(p => p.UserId).HasColumnName("user_id");
        builder.Property(p => p.Type).HasColumnName("type");
        builder.Property(p => p.InApp).HasColumnName("in_app").IsRequired();
        builder.Property(p => p.Email).HasColumnName("email").IsRequired();
        builder.Property(p => p.Digest).HasColumnName("digest").IsRequired();
        builder.Property(p => p.UpdatedAt).HasColumnName("updated_at").IsRequired();
    }
}
