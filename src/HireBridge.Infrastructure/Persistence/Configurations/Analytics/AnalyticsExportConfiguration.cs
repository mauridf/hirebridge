using HireBridge.Domain.Analytics;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Analytics;

public sealed class AnalyticsExportConfiguration : IEntityTypeConfiguration<AnalyticsExport>
{
    public void Configure(EntityTypeBuilder<AnalyticsExport> builder)
    {
        builder.ToTable("analytics_exports", "analytics");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(x => x.RequestedBy).HasColumnName("requested_by").IsRequired();
        builder.Property(x => x.ReportType).HasColumnName("report_type").IsRequired();
        builder.Property(x => x.PeriodFrom).HasColumnName("period_from").IsRequired();
        builder.Property(x => x.PeriodTo).HasColumnName("period_to").IsRequired();
        builder.Property(x => x.Format).HasColumnName("format").IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").IsRequired();
        builder.Property(x => x.FileName).HasColumnName("file_name");
        builder.Property(x => x.DownloadUrl).HasColumnName("download_url");
        builder.Property(x => x.SizeBytes).HasColumnName("size_bytes");
        builder.Property(x => x.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(x => x.ExpiresAt).HasColumnName("expires_at");
        builder.Property(x => x.CompletedAt).HasColumnName("completed_at");
        builder.HasIndex(x => new { x.CompanyId, x.CreatedAt }).HasDatabaseName("ix_analytics_exports_company_created");
    }
}
