using HireBridge.Domain.Ai;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Ai;

public sealed class AiRunConfiguration : IEntityTypeConfiguration<AiRun>
{
    public void Configure(EntityTypeBuilder<AiRun> builder)
    {
        builder.ToTable("ai_runs", "ai");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Id).HasColumnName("id");
        builder.Property(r => r.UserId).HasColumnName("user_id");
        builder.Property(r => r.CompanyId).HasColumnName("company_id");
        builder.Property(r => r.Feature).HasColumnName("feature").HasConversion<string>().IsRequired();
        builder.Property(r => r.Provider).HasColumnName("provider").IsRequired();
        builder.Property(r => r.Model).HasColumnName("model").IsRequired();
        builder.Property(r => r.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(r => r.InputTokens).HasColumnName("input_tokens");
        builder.Property(r => r.OutputTokens).HasColumnName("output_tokens");
        builder.Property(r => r.CostUsd).HasColumnName("cost_usd").HasColumnType("numeric(10,6)");
        builder.Property(r => r.LatencyMs).HasColumnName("latency_ms");
        builder.Property(r => r.PromptHash).HasColumnName("prompt_hash");
        builder.Property(r => r.RequestId).HasColumnName("request_id");
        builder.Property(r => r.ErrorCode).HasColumnName("error_code");
        builder.Property(r => r.CreatedAt).HasColumnName("created_at").IsRequired();

        builder.HasIndex(r => new { r.CompanyId, r.CreatedAt }).HasDatabaseName("ix_ai_runs_company_time");
        builder.HasIndex(r => new { r.Feature, r.CreatedAt }).HasDatabaseName("ix_ai_runs_feature_time");
    }
}
