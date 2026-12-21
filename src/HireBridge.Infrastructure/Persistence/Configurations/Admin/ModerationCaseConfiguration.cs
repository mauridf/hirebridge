using HireBridge.Domain.Admin;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Admin;

public sealed class ModerationCaseConfiguration : IEntityTypeConfiguration<ModerationCase>
{
    public void Configure(EntityTypeBuilder<ModerationCase> builder)
    {
        builder.ToTable("moderation_cases", "admin");
        builder.HasKey(m => m.Id);
        builder.Property(m => m.Id).HasColumnName("id");
        builder.Property(m => m.ReporterId).HasColumnName("reporter_id");
        builder.Property(m => m.EntityType).HasColumnName("entity_type").HasConversion<string>().IsRequired();
        builder.Property(m => m.EntityId).HasColumnName("entity_id").IsRequired();
        builder.Property(m => m.CompanyId).HasColumnName("company_id");
        builder.Property(m => m.Reason).HasColumnName("reason").IsRequired();
        builder.Property(m => m.Details).HasColumnName("details");
        builder.Property(m => m.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(m => m.Resolution).HasColumnName("resolution");
        builder.Property(m => m.ReviewedBy).HasColumnName("reviewed_by");
        builder.Property(m => m.ReviewedAt).HasColumnName("reviewed_at");
        builder.Property(m => m.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.HasIndex(m => new { m.Status, m.CreatedAt }).HasDatabaseName("ix_moderation_status");
        builder.Ignore(m => m.DomainEvents);
    }
}
