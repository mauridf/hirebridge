using HireBridge.Domain.Candidates;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Candidate;

public sealed class CandidateCertificationConfiguration : IEntityTypeConfiguration<CandidateCertification>
{
    public void Configure(EntityTypeBuilder<CandidateCertification> builder)
    {
        builder.ToTable("candidate_certifications", "candidate");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).HasColumnName("id");
        builder.Property(c => c.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(c => c.Name).HasColumnName("name").IsRequired();
        builder.Property(c => c.Issuer).HasColumnName("issuer");
        builder.Property(c => c.IssueDate).HasColumnName("issue_date");
        builder.Property(c => c.ExpiryDate).HasColumnName("expiry_date");
        builder.Property(c => c.CredentialUrl).HasColumnName("credential_url");
        builder.Property(c => c.CreatedAt).HasColumnName("created_at").IsRequired();
    }
}
