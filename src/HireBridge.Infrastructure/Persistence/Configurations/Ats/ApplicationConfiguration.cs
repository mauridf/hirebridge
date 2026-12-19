using HireBridge.Domain.Ats;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ApplicationEntity = HireBridge.Domain.Ats.Application;

namespace HireBridge.Infrastructure.Persistence.Configurations.Ats;

public sealed class ApplicationConfiguration : IEntityTypeConfiguration<ApplicationEntity>
{
    public void Configure(EntityTypeBuilder<ApplicationEntity> builder)
    {
        builder.ToTable("applications", "ats");
        builder.HasKey(a => a.Id);

        builder.Property(a => a.Id).HasColumnName("id");
        builder.Property(a => a.JobId).HasColumnName("job_id").IsRequired();
        builder.Property(a => a.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(a => a.CandidateId).HasColumnName("candidate_id").IsRequired();
        builder.Property(a => a.StageId).HasColumnName("stage_id");
        builder.Property(a => a.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(a => a.Source).HasColumnName("source").HasConversion<string>().IsRequired();
        builder.Property(a => a.ResumeId).HasColumnName("resume_id");
        builder.Property(a => a.CoverLetter).HasColumnName("cover_letter");
        builder.Property(a => a.MatchScore).HasColumnName("match_score");
        builder.Property(a => a.MatchBreakdownJson).HasColumnName("match_breakdown").HasColumnType("jsonb");
        builder.Property(a => a.RejectionReason).HasColumnName("rejection_reason");
        builder.Property(a => a.RejectedBy).HasColumnName("rejected_by");
        builder.Property(a => a.RejectedAt).HasColumnName("rejected_at");
        builder.Property(a => a.WithdrawnAt).HasColumnName("withdrawn_at");
        builder.Property(a => a.HiredAt).HasColumnName("hired_at");
        builder.Property(a => a.AppliedAt).HasColumnName("applied_at").IsRequired();
        builder.Property(a => a.LastStageAt).HasColumnName("last_stage_at").IsRequired();
        builder.Property(a => a.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(a => a.UpdatedAt).HasColumnName("updated_at").IsRequired();

        builder.Property(a => a.SlaDueAt).HasColumnName("sla_due_at");
        builder.Property(a => a.Priority).HasColumnName("priority").IsRequired().HasDefaultValue(0);

        builder.OwnsMany(a => a.Answers, ans =>
        {
            ans.ToTable("application_answers", "ats");
            ans.WithOwner().HasForeignKey(x => x.ApplicationId);
            ans.HasKey(x => x.Id);
            ans.Property(x => x.Id).HasColumnName("id");
            ans.Property(x => x.ApplicationId).HasColumnName("application_id");
            ans.Property(x => x.QuestionId).HasColumnName("question_id");
            ans.Property(x => x.AnswerJson).HasColumnName("answer").HasColumnType("jsonb");
            ans.Property(x => x.CreatedAt).HasColumnName("created_at");
        });

        builder.OwnsMany(a => a.Events, ev =>
        {
            ev.ToTable("application_events", "ats");
            ev.WithOwner().HasForeignKey(x => x.ApplicationId);
            ev.HasKey(x => x.Id);
            ev.Property(x => x.Id).HasColumnName("id");
            ev.Property(x => x.ApplicationId).HasColumnName("application_id");
            ev.Property(x => x.Type).HasColumnName("type");
            ev.Property(x => x.FromStatus).HasColumnName("from_status");
            ev.Property(x => x.ToStatus).HasColumnName("to_status");
            ev.Property(x => x.FromStageId).HasColumnName("from_stage_id");
            ev.Property(x => x.ToStageId).HasColumnName("to_stage_id");
            ev.Property(x => x.ActorId).HasColumnName("actor_id");
            ev.Property(x => x.Note).HasColumnName("note");
            ev.Property(x => x.MetadataJson).HasColumnName("metadata").HasColumnType("jsonb");
            ev.Property(x => x.CreatedAt).HasColumnName("created_at");
        });

        builder.OwnsMany(a => a.Notes, n =>
        {
            n.ToTable("application_notes", "ats");
            n.WithOwner().HasForeignKey(x => x.ApplicationId);
            n.HasKey(x => x.Id);
            n.Property(x => x.Id).HasColumnName("id");
            n.Property(x => x.ApplicationId).HasColumnName("application_id");
            n.Property(x => x.AuthorId).HasColumnName("author_id");
            n.Property(x => x.Body).HasColumnName("body");
            n.Property(x => x.CreatedAt).HasColumnName("created_at");
            n.Property(x => x.UpdatedAt).HasColumnName("updated_at");
        });

        builder.HasIndex(a => new { a.JobId, a.CandidateId }).IsUnique().HasDatabaseName("ux_applications_job_candidate");
        builder.HasIndex(a => new { a.CompanyId, a.Status, a.AppliedAt }).HasDatabaseName("ix_applications_company_status");
        builder.HasIndex(a => new { a.JobId, a.StageId }).HasDatabaseName("ix_applications_job_stage");
        builder.HasIndex(a => new { a.CandidateId, a.AppliedAt }).HasDatabaseName("ix_applications_candidate");

        builder.Ignore(a => a.DomainEvents);
    }
}
