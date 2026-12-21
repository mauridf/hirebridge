using HireBridge.Domain.Admin;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Admin;

public sealed class LgpdRequestConfiguration : IEntityTypeConfiguration<LgpdRequest>
{
    public void Configure(EntityTypeBuilder<LgpdRequest> builder)
    {
        builder.ToTable("lgpd_requests", "admin");
        builder.HasKey(l => l.Id);
        builder.Property(l => l.Id).HasColumnName("id");
        builder.Property(l => l.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(l => l.Type).HasColumnName("type").HasConversion<string>().IsRequired();
        builder.Property(l => l.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(l => l.Notes).HasColumnName("notes");
        builder.Property(l => l.FileId).HasColumnName("file_id");
        builder.Property(l => l.RequestedAt).HasColumnName("requested_at").IsRequired();
        builder.Property(l => l.DueAt).HasColumnName("due_at").IsRequired();
        builder.Property(l => l.CompletedAt).HasColumnName("completed_at");
        builder.Property(l => l.HandledBy).HasColumnName("handled_by");
        builder.HasIndex(l => new { l.Status, l.DueAt }).HasDatabaseName("ix_lgpd_status");
        builder.Ignore(l => l.DomainEvents);
    }
}
