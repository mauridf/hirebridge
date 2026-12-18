using HireBridge.Domain.Jobs;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Job;

public sealed class SavedJobConfiguration : IEntityTypeConfiguration<SavedJob>
{
    public void Configure(EntityTypeBuilder<SavedJob> builder)
    {
        builder.ToTable("saved_jobs", "job");
        builder.HasKey(s => new { s.UserId, s.JobId });
        builder.Property(s => s.UserId).HasColumnName("user_id");
        builder.Property(s => s.JobId).HasColumnName("job_id");
        builder.Property(s => s.CreatedAt).HasColumnName("created_at");
    }
}

public sealed class JobAlertConfiguration : IEntityTypeConfiguration<JobAlert>
{
    public void Configure(EntityTypeBuilder<JobAlert> builder)
    {
        builder.ToTable("job_alerts", "job");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).HasColumnName("id");
        builder.Property(a => a.UserId).HasColumnName("user_id");
        builder.Property(a => a.Name).HasColumnName("name");
        builder.Property(a => a.Filters).HasColumnName("filters").HasColumnType("jsonb");
        builder.Property(a => a.Frequency).HasColumnName("frequency");
        builder.Property(a => a.IsActive).HasColumnName("is_active");
        builder.Property(a => a.LastSentAt).HasColumnName("last_sent_at");
        builder.Property(a => a.CreatedAt).HasColumnName("created_at");
    }
}
