using HireBridge.Domain.Integrations;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Integrations;

public sealed class IntegrationConnectionConfiguration : IEntityTypeConfiguration<IntegrationConnection>
{
    public void Configure(EntityTypeBuilder<IntegrationConnection> builder)
    {
        builder.ToTable("integration_connections", "integration");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(x => x.Kind).HasColumnName("kind").IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").IsRequired();
        builder.Property(x => x.Account).HasColumnName("account");
        builder.Property(x => x.MetadataJson).HasColumnName("metadata").HasColumnType("jsonb").IsRequired();
        builder.Property(x => x.LastSyncAt).HasColumnName("last_sync_at");
        builder.Property(x => x.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(x => x.UpdatedAt).HasColumnName("updated_at").IsRequired();
        builder.HasIndex(x => new { x.CompanyId, x.Kind }).IsUnique().HasDatabaseName("ux_integration_connections_company_kind");
    }
}

public sealed class CompanyApiKeyConfiguration : IEntityTypeConfiguration<CompanyApiKey>
{
    public void Configure(EntityTypeBuilder<CompanyApiKey> builder)
    {
        builder.ToTable("company_api_keys", "integration");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(x => x.Name).HasColumnName("name").IsRequired();
        builder.Property(x => x.Prefix).HasColumnName("prefix").IsRequired();
        builder.Property(x => x.KeyHash).HasColumnName("key_hash").IsRequired();
        builder.Property(x => x.ScopesJson).HasColumnName("scopes").HasColumnType("jsonb").IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").IsRequired();
        builder.Property(x => x.CreatedBy).HasColumnName("created_by").IsRequired();
        builder.Property(x => x.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(x => x.LastUsedAt).HasColumnName("last_used_at");
        builder.Property(x => x.RevokedAt).HasColumnName("revoked_at");
        builder.HasIndex(x => x.CompanyId).HasDatabaseName("ix_company_api_keys_company");
        builder.HasIndex(x => x.KeyHash).IsUnique().HasDatabaseName("ux_company_api_keys_hash");
    }
}

public sealed class WebhookConfiguration : IEntityTypeConfiguration<Webhook>
{
    public void Configure(EntityTypeBuilder<Webhook> builder)
    {
        builder.ToTable("webhooks", "integration");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(x => x.Url).HasColumnName("url").IsRequired();
        builder.Property(x => x.EventsJson).HasColumnName("events").HasColumnType("jsonb").IsRequired();
        builder.Property(x => x.Description).HasColumnName("description");
        builder.Property(x => x.Secret).HasColumnName("secret").IsRequired();
        builder.Property(x => x.Status).HasColumnName("status").IsRequired();
        builder.Property(x => x.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(x => x.UpdatedAt).HasColumnName("updated_at").IsRequired();
        builder.Property(x => x.LastDeliveryAt).HasColumnName("last_delivery_at");
        builder.Property(x => x.LastDeliveryStatus).HasColumnName("last_delivery_status");
        builder.HasIndex(x => x.CompanyId).HasDatabaseName("ix_webhooks_company");
    }
}

public sealed class WebhookDeliveryConfiguration : IEntityTypeConfiguration<WebhookDelivery>
{
    public void Configure(EntityTypeBuilder<WebhookDelivery> builder)
    {
        builder.ToTable("webhook_deliveries", "integration");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(x => x.WebhookId).HasColumnName("webhook_id").IsRequired();
        builder.Property(x => x.Event).HasColumnName("event").IsRequired();
        builder.Property(x => x.Destination).HasColumnName("destination").IsRequired();
        builder.Property(x => x.HttpStatus).HasColumnName("http_status").IsRequired();
        builder.Property(x => x.LatencyMs).HasColumnName("latency_ms").IsRequired();
        builder.Property(x => x.Success).HasColumnName("success").IsRequired();
        builder.Property(x => x.PayloadJson).HasColumnName("payload").HasColumnType("jsonb");
        builder.Property(x => x.DeliveredAt).HasColumnName("delivered_at").IsRequired();
        builder.HasIndex(x => new { x.CompanyId, x.WebhookId }).HasDatabaseName("ix_webhook_deliveries_company_webhook");
    }
}
