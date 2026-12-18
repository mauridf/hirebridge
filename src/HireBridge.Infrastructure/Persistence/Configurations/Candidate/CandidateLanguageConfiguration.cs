using HireBridge.Domain.Candidates;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Candidate;

public sealed class CandidateLanguageConfiguration : IEntityTypeConfiguration<CandidateLanguage>
{
    public void Configure(EntityTypeBuilder<CandidateLanguage> builder)
    {
        builder.ToTable("candidate_languages", "candidate");
        builder.HasKey(l => l.Id);
        builder.Property(l => l.Id).HasColumnName("id");
        builder.Property(l => l.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(l => l.Language).HasColumnName("language").IsRequired();
        builder.Property(l => l.Proficiency).HasColumnName("proficiency").HasConversion<string>().IsRequired();
        builder.Property(l => l.CreatedAt).HasColumnName("created_at").IsRequired();
    }
}
