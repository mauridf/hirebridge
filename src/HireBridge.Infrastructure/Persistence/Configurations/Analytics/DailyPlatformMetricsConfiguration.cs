using HireBridge.Domain.Analytics;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Analytics;

public sealed class DailyPlatformMetricsConfiguration : IEntityTypeConfiguration<DailyPlatformMetrics>
{
    public void Configure(EntityTypeBuilder<DailyPlatformMetrics> builder)
    {
        builder.ToTable("daily_platform_metrics", "analytics");
        builder.HasKey(m => m.Id);
        builder.Property(m => m.Id).HasColumnName("id");
        builder.Property(m => m.Day).HasColumnName("day").IsRequired();
        builder.Property(m => m.ActiveCompanies).HasColumnName("active_companies").IsRequired();
        builder.Property(m => m.NewCompanies).HasColumnName("new_companies").IsRequired();
        builder.Property(m => m.ActiveCandidates).HasColumnName("active_candidates").IsRequired();
        builder.Property(m => m.NewCandidates).HasColumnName("new_candidates").IsRequired();
        builder.Property(m => m.PublishedJobs).HasColumnName("published_jobs").IsRequired();
        builder.Property(m => m.Applications).HasColumnName("applications").IsRequired();
        builder.Property(m => m.Hires).HasColumnName("hires").IsRequired();
        builder.Property(m => m.MrrCents).HasColumnName("mrr_cents").IsRequired();
        builder.Property(m => m.AiRuns).HasColumnName("ai_runs").IsRequired();
        builder.Property(m => m.AiCostUsd).HasColumnName("ai_cost_usd").HasColumnType("numeric(12,4)").IsRequired();

        builder.HasIndex(m => m.Day).IsUnique().HasDatabaseName("ux_daily_platform_metrics");
    }
}
