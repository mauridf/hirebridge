using HireBridge.Domain.Candidates;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Candidate;

public sealed class CandidateResumeConfiguration : IEntityTypeConfiguration<CandidateResume>
{
    public void Configure(EntityTypeBuilder<CandidateResume> builder)
    {
        builder.ToTable("candidate_resumes", "candidate");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Id).HasColumnName("id");
        builder.Property(r => r.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(r => r.Name).HasColumnName("name").IsRequired();
        builder.Property(r => r.Template).HasColumnName("template").IsRequired();
        builder.Property(r => r.TargetJobId).HasColumnName("target_job_id");
        builder.Property(r => r.ContentJson).HasColumnName("content").HasColumnType("jsonb").IsRequired();
        builder.Property(r => r.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(r => r.AtsScore).HasColumnName("ats_score");
        builder.Property(r => r.AtsReportJson).HasColumnName("ats_report").HasColumnType("jsonb");
        builder.Property(r => r.PdfFileId).HasColumnName("pdf_file_id");
        builder.Property(r => r.DocxFileId).HasColumnName("docx_file_id");
        builder.Property(r => r.IsPrimary).HasColumnName("is_primary").IsRequired();
        builder.Property(r => r.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(r => r.UpdatedAt).HasColumnName("updated_at").IsRequired();

        builder.HasIndex(r => r.UserId).HasDatabaseName("ix_resumes_user");
        builder.Ignore(r => r.DomainEvents);
    }
}
