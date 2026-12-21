using HireBridge.Domain.Analytics;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Analytics;

public sealed class DailyCompanyMetricsConfiguration : IEntityTypeConfiguration<DailyCompanyMetrics>
{
    public void Configure(EntityTypeBuilder<DailyCompanyMetrics> builder)
    {
        builder.ToTable("daily_company_metrics", "analytics");
        builder.HasKey(m => m.Id);
        builder.Property(m => m.Id).HasColumnName("id");
        builder.Property(m => m.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(m => m.Day).HasColumnName("day").IsRequired();
        builder.Property(m => m.ActiveJobs).HasColumnName("active_jobs").IsRequired();
        builder.Property(m => m.NewJobs).HasColumnName("new_jobs").IsRequired();
        builder.Property(m => m.JobViews).HasColumnName("job_views").IsRequired();
        builder.Property(m => m.LandingViews).HasColumnName("landing_views").IsRequired();
        builder.Property(m => m.Applications).HasColumnName("applications").IsRequired();
        builder.Property(m => m.Interviews).HasColumnName("interviews").IsRequired();
        builder.Property(m => m.Offers).HasColumnName("offers").IsRequired();
        builder.Property(m => m.Hires).HasColumnName("hires").IsRequired();
        builder.Property(m => m.AvgMatchScore).HasColumnName("avg_match_score").HasColumnType("numeric(5,2)");
        builder.Property(m => m.AvgTimeToHireDays).HasColumnName("avg_time_to_hire_days").HasColumnType("numeric(6,2)");

        builder.HasIndex(m => new { m.CompanyId, m.Day }).IsUnique().HasDatabaseName("ux_daily_company_metrics");
    }
}
