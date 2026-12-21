using HireBridge.Domain.Notify;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Notify;

public sealed class EmailLogConfiguration : IEntityTypeConfiguration<EmailLog>
{
    public void Configure(EntityTypeBuilder<EmailLog> builder)
    {
        builder.ToTable("email_log", "notify");
        builder.HasKey(e => e.Id);
        builder.Property(e => e.Id).HasColumnName("id");
        builder.Property(e => e.UserId).HasColumnName("user_id");
        builder.Property(e => e.ToEmail).HasColumnName("to_email").HasColumnType("citext").IsRequired();
        builder.Property(e => e.Template).HasColumnName("template").IsRequired();
        builder.Property(e => e.Subject).HasColumnName("subject").IsRequired();
        builder.Property(e => e.Provider).HasColumnName("provider");
        builder.Property(e => e.ProviderId).HasColumnName("provider_id");
        builder.Property(e => e.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(e => e.Error).HasColumnName("error");
        builder.Property(e => e.CreatedAt).HasColumnName("created_at").IsRequired();
    }
}
