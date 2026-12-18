using HireBridge.Domain.Candidates;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Candidate;

public sealed class CandidateExperienceConfiguration : IEntityTypeConfiguration<CandidateExperience>
{
    public void Configure(EntityTypeBuilder<CandidateExperience> builder)
    {
        builder.ToTable("candidate_experiences", "candidate");
        builder.HasKey(e => e.Id);
        builder.Property(e => e.Id).HasColumnName("id");
        builder.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(e => e.CompanyName).HasColumnName("company_name").IsRequired();
        builder.Property(e => e.Title).HasColumnName("title").IsRequired();
        builder.Property(e => e.EmploymentType).HasColumnName("employment_type");
        builder.Property(e => e.Location).HasColumnName("location");
        builder.Property(e => e.WorkModel).HasColumnName("work_model");
        builder.Property(e => e.StartDate).HasColumnName("start_date").IsRequired();
        builder.Property(e => e.EndDate).HasColumnName("end_date");
        builder.Property(e => e.IsCurrent).HasColumnName("is_current").IsRequired();
        builder.Property(e => e.Description).HasColumnName("description");
        builder.Property(e => e.AchievementsJson).HasColumnName("achievements").HasColumnType("jsonb").IsRequired();
        builder.Property(e => e.Skills).HasColumnName("skills").HasColumnType("text[]");
        builder.Property(e => e.SortOrder).HasColumnName("sort_order").IsRequired();
        builder.Property(e => e.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(e => e.UpdatedAt).HasColumnName("updated_at").IsRequired();

        builder.HasIndex(e => e.UserId).HasDatabaseName("ix_experiences_user");
    }
}
