using HireBridge.Domain.Ats;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Ats;

public sealed class TalentPoolEntryConfiguration : IEntityTypeConfiguration<TalentPoolEntry>
{
    public void Configure(EntityTypeBuilder<TalentPoolEntry> builder)
    {
        builder.ToTable("talent_pool_entries", "ats");
        builder.HasKey(e => e.Id);
        builder.Property(e => e.Id).HasColumnName("id");
        builder.Property(e => e.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(e => e.CandidateId).HasColumnName("candidate_id").IsRequired();
        builder.Property(e => e.Source).HasColumnName("source").IsRequired();
        builder.Property(e => e.Tags).HasColumnName("tags").HasColumnType("text[]");
        builder.Property(e => e.Notes).HasColumnName("notes");
        builder.Property(e => e.ConsentId).HasColumnName("consent_id");
        builder.Property(e => e.ExpiresAt).HasColumnName("expires_at").IsRequired();
        builder.Property(e => e.CreatedBy).HasColumnName("created_by").IsRequired();
        builder.Property(e => e.CreatedAt).HasColumnName("created_at").IsRequired();

        builder.HasIndex(e => new { e.CompanyId, e.CandidateId }).IsUnique().HasDatabaseName("ux_talent_pool_company_candidate");
        builder.HasIndex(e => new { e.CompanyId, e.ExpiresAt }).HasDatabaseName("ix_talent_pool_company");
    }
}
