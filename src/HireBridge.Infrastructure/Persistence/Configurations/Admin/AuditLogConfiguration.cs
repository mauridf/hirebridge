using HireBridge.Domain.Admin;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Admin;

public sealed class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> builder)
    {
        builder.ToTable("audit_logs", "admin");
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).HasColumnName("id");
        builder.Property(a => a.ActorUserId).HasColumnName("actor_user_id");
        builder.Property(a => a.ActorRole).HasColumnName("actor_role");
        builder.Property(a => a.CompanyId).HasColumnName("company_id");
        builder.Property(a => a.Action).HasColumnName("action").IsRequired();
        builder.Property(a => a.EntityType).HasColumnName("entity_type").IsRequired();
        builder.Property(a => a.EntityId).HasColumnName("entity_id");
        builder.Property(a => a.BeforeJson).HasColumnName("before").HasColumnType("jsonb");
        builder.Property(a => a.AfterJson).HasColumnName("after").HasColumnType("jsonb");
        builder.Property(a => a.Ip).HasColumnName("ip").HasColumnType("inet")
            .HasConversion(
                v => v == null ? null : System.Net.IPAddress.Parse(v),
                v => v == null ? null : v.ToString());
        builder.Property(a => a.UserAgent).HasColumnName("user_agent");
        builder.Property(a => a.RequestId).HasColumnName("request_id");
        builder.Property(a => a.Reason).HasColumnName("reason");
        builder.Property(a => a.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.HasIndex(a => new { a.CompanyId, a.CreatedAt }).HasDatabaseName("ix_audit_company_time");
        builder.HasIndex(a => new { a.ActorUserId, a.CreatedAt }).HasDatabaseName("ix_audit_actor_time");
        builder.HasIndex(a => new { a.EntityType, a.EntityId, a.CreatedAt }).HasDatabaseName("ix_audit_entity");
    }
}
