using HireBridge.Domain.Ats;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Ats;

public sealed class InterviewConfiguration : IEntityTypeConfiguration<Interview>
{
    public void Configure(EntityTypeBuilder<Interview> builder)
    {
        builder.ToTable("interviews", "ats");
        builder.HasKey(i => i.Id);

        builder.Property(i => i.Id).HasColumnName("id");
        builder.Property(i => i.ApplicationId).HasColumnName("application_id").IsRequired();
        builder.Property(i => i.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(i => i.Title).HasColumnName("title").IsRequired();
        builder.Property(i => i.Kind).HasColumnName("kind").HasConversion<string>().IsRequired();
        builder.Property(i => i.ScheduledAt).HasColumnName("scheduled_at").IsRequired();
        builder.Property(i => i.DurationMin).HasColumnName("duration_min").IsRequired();
        builder.Property(i => i.Modality).HasColumnName("modality").HasConversion<string>().IsRequired();
        builder.Property(i => i.Location).HasColumnName("location");
        builder.Property(i => i.MeetingUrl).HasColumnName("meeting_url");
        builder.Property(i => i.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(i => i.CreatedBy).HasColumnName("created_by").IsRequired();
        builder.Property(i => i.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(i => i.UpdatedAt).HasColumnName("updated_at").IsRequired();

        builder.OwnsMany(i => i.Feedbacks, f =>
        {
            f.ToTable("interview_feedback", "ats");
            f.WithOwner().HasForeignKey(x => x.InterviewId);
            f.HasKey(x => x.Id);
            f.Property(x => x.Id).HasColumnName("id");
            f.Property(x => x.InterviewId).HasColumnName("interview_id");
            f.Property(x => x.InterviewerId).HasColumnName("interviewer_id");
            f.Property(x => x.ScorecardJson).HasColumnName("scorecard").HasColumnType("jsonb");
            f.Property(x => x.Recommendation).HasColumnName("recommendation");
            f.Property(x => x.Notes).HasColumnName("notes");
            f.Property(x => x.SubmittedAt).HasColumnName("submitted_at");
            f.Property(x => x.CreatedAt).HasColumnName("created_at");
        });

        builder.HasIndex(i => new { i.CompanyId, i.ScheduledAt }).HasDatabaseName("ix_interviews_company_date");
        builder.HasIndex(i => i.ApplicationId).HasDatabaseName("ix_interviews_application");
        builder.Ignore(i => i.DomainEvents);
    }
}
