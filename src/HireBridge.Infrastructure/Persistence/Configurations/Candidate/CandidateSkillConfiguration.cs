using HireBridge.Domain.Candidates;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Candidate;

public sealed class CandidateSkillConfiguration : IEntityTypeConfiguration<CandidateSkill>
{
    public void Configure(EntityTypeBuilder<CandidateSkill> builder)
    {
        builder.ToTable("candidate_skills", "candidate");
        builder.HasKey(s => new { s.UserId, s.SkillId });
        builder.Property(s => s.UserId).HasColumnName("user_id");
        builder.Property(s => s.SkillId).HasColumnName("skill_id");
        builder.Property(s => s.Level).HasColumnName("level").HasConversion<string>().IsRequired();
        builder.Property(s => s.YearsExperience).HasColumnName("years_experience").HasColumnType("numeric(4,1)");
        builder.Property(s => s.Evidence).HasColumnName("evidence");

        builder.HasIndex(s => s.SkillId).HasDatabaseName("ix_candidate_skills_skill");
    }
}
