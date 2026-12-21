using HireBridge.Domain.Notify;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Notify;

public sealed class NotificationConfiguration : IEntityTypeConfiguration<Notification>
{
    public void Configure(EntityTypeBuilder<Notification> builder)
    {
        builder.ToTable("notifications", "notify");
        builder.HasKey(n => n.Id);
        builder.Property(n => n.Id).HasColumnName("id");
        builder.Property(n => n.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(n => n.Type).HasColumnName("type").IsRequired();
        builder.Property(n => n.Title).HasColumnName("title").IsRequired();
        builder.Property(n => n.Body).HasColumnName("body").IsRequired();
        builder.Property(n => n.ActionUrl).HasColumnName("action_url");
        builder.Property(n => n.DataJson).HasColumnName("data").HasColumnType("jsonb");
        builder.Property(n => n.Channel).HasColumnName("channel").HasConversion<string>().IsRequired();
        builder.Property(n => n.ReadAt).HasColumnName("read_at");
        builder.Property(n => n.SentAt).HasColumnName("sent_at");
        builder.Property(n => n.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.HasIndex(n => new { n.UserId, n.CreatedAt }).HasDatabaseName("ix_notifications_user").IsDescending(false, true);
        builder.HasIndex(n => n.UserId).HasDatabaseName("ix_notifications_user_unread").HasFilter("read_at IS NULL");
    }
}
