using HireBridge.Domain.Candidates;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Candidate;

public sealed class CandidateDocumentConfiguration : IEntityTypeConfiguration<CandidateDocument>
{
    public void Configure(EntityTypeBuilder<CandidateDocument> builder)
    {
        builder.ToTable("candidate_documents", "candidate");
        builder.HasKey(d => d.Id);
        builder.Property(d => d.Id).HasColumnName("id");
        builder.Property(d => d.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(d => d.Kind).HasColumnName("kind").HasConversion<string>().IsRequired();
        builder.Property(d => d.FileId).HasColumnName("file_id").IsRequired();
        builder.Property(d => d.OriginalName).HasColumnName("original_name");
        builder.Property(d => d.ParsedText).HasColumnName("parsed_text");
        builder.Property(d => d.ParsedData).HasColumnName("parsed_data").HasColumnType("jsonb");
        builder.Property(d => d.IsPrimary).HasColumnName("is_primary").IsRequired();
        builder.Property(d => d.CreatedAt).HasColumnName("created_at").IsRequired();
    }
}
