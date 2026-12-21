using HireBridge.Domain.Analytics;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Analytics;

public sealed class AnalyticsEventConfiguration : IEntityTypeConfiguration<AnalyticsEvent>
{
    public void Configure(EntityTypeBuilder<AnalyticsEvent> builder)
    {
        builder.ToTable("events", "analytics");
        builder.HasKey(e => e.Id);
        builder.Property(e => e.Id).HasColumnName("id");
        builder.Property(e => e.CompanyId).HasColumnName("company_id");
        builder.Property(e => e.UserId).HasColumnName("user_id");
        builder.Property(e => e.SessionId).HasColumnName("session_id");
        builder.Property(e => e.EventName).HasColumnName("event_name").IsRequired();
        builder.Property(e => e.EntityType).HasColumnName("entity_type");
        builder.Property(e => e.EntityId).HasColumnName("entity_id");
        builder.Property(e => e.PropertiesJson).HasColumnName("properties").HasColumnType("jsonb").IsRequired();
        builder.Property(e => e.OccurredAt).HasColumnName("occurred_at").IsRequired();
        builder.Property(e => e.IpHash).HasColumnName("ip_hash");
        builder.Property(e => e.UserAgentHash).HasColumnName("user_agent_hash");

        builder.HasIndex(e => new { e.CompanyId, e.OccurredAt }).HasDatabaseName("ix_events_company_time");
        builder.HasIndex(e => new { e.EventName, e.OccurredAt }).HasDatabaseName("ix_events_name_time");
        builder.Property(e => e.PropertiesJson).HasColumnType("jsonb");
    }
}
