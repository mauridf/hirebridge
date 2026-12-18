using HireBridge.Domain.Candidates;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Candidate;

public sealed class CandidatePreferenceConfiguration : IEntityTypeConfiguration<CandidatePreference>
{
    public void Configure(EntityTypeBuilder<CandidatePreference> builder)
    {
        builder.ToTable("candidate_preferences", "candidate");
        builder.HasKey(p => p.UserId);
        builder.Property(p => p.UserId).HasColumnName("user_id");
        builder.Property(p => p.DesiredTitles).HasColumnName("desired_titles").HasColumnType("text[]");
        builder.Property(p => p.DesiredLocations).HasColumnName("desired_locations").HasColumnType("text[]");
        builder.Property(p => p.DesiredWorkModels).HasColumnName("desired_work_models").HasColumnType("text[]");
        builder.Property(p => p.DesiredContracts).HasColumnName("desired_contracts").HasColumnType("text[]");
        builder.Property(p => p.DesiredIndustries).HasColumnName("desired_industries").HasColumnType("text[]");
        builder.Property(p => p.MinSalaryCents).HasColumnName("min_salary_cents");
        builder.Property(p => p.Availability).HasColumnName("availability");
        builder.Property(p => p.Relocate).HasColumnName("relocate").IsRequired();
        builder.Property(p => p.UpdatedAt).HasColumnName("updated_at").IsRequired();
    }
}
