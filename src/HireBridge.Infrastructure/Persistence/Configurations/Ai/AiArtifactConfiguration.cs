using HireBridge.Domain.Ai;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Ai;

public sealed class AiArtifactConfiguration : IEntityTypeConfiguration<AiArtifact>
{
    public void Configure(EntityTypeBuilder<AiArtifact> builder)
    {
        builder.ToTable("ai_artifacts", "ai");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).HasColumnName("id");
        builder.Property(a => a.RunId).HasColumnName("run_id");
        builder.Property(a => a.UserId).HasColumnName("user_id");
        builder.Property(a => a.CompanyId).HasColumnName("company_id");
        builder.Property(a => a.Kind).HasColumnName("kind").IsRequired();
        builder.Property(a => a.EntityType).HasColumnName("entity_type");
        builder.Property(a => a.EntityId).HasColumnName("entity_id");
        builder.Property(a => a.ContentJson).HasColumnName("content").HasColumnType("jsonb").IsRequired();
        builder.Property(a => a.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(a => a.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(a => a.UpdatedAt).HasColumnName("updated_at").IsRequired();
        builder.Ignore(a => a.DomainEvents);
    }
}
