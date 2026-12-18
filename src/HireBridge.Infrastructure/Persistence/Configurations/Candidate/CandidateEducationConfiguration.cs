using HireBridge.Domain.Candidates;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Candidate;

public sealed class CandidateEducationConfiguration : IEntityTypeConfiguration<CandidateEducation>
{
    public void Configure(EntityTypeBuilder<CandidateEducation> builder)
    {
        builder.ToTable("candidate_education", "candidate");
        builder.HasKey(e => e.Id);
        builder.Property(e => e.Id).HasColumnName("id");
        builder.Property(e => e.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(e => e.Institution).HasColumnName("institution").IsRequired();
        builder.Property(e => e.Degree).HasColumnName("degree").IsRequired();
        builder.Property(e => e.FieldOfStudy).HasColumnName("field_of_study");
        builder.Property(e => e.Level).HasColumnName("level").IsRequired();
        builder.Property(e => e.StartYear).HasColumnName("start_year");
        builder.Property(e => e.EndYear).HasColumnName("end_year");
        builder.Property(e => e.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(e => e.Description).HasColumnName("description");
        builder.Property(e => e.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(e => e.UpdatedAt).HasColumnName("updated_at").IsRequired();

        builder.HasIndex(e => e.UserId).HasDatabaseName("ix_education_user");
    }
}
