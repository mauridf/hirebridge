using HireBridge.Domain.Content;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Content;

public sealed class PageVersionConfiguration : IEntityTypeConfiguration<PageVersion>
{
    public void Configure(EntityTypeBuilder<PageVersion> builder)
    {
        builder.ToTable("page_versions", "content");
        builder.HasKey(v => v.Id);
        builder.Property(v => v.Id).HasColumnName("id");
        builder.Property(v => v.PageId).HasColumnName("page_id").IsRequired();
        builder.Property(v => v.Version).HasColumnName("version").IsRequired();
        builder.Property(v => v.Snapshot).HasColumnName("snapshot").HasColumnType("jsonb").IsRequired();
        builder.Property(v => v.CreatedBy).HasColumnName("created_by").IsRequired();
        builder.Property(v => v.CreatedAt).HasColumnName("created_at").IsRequired();

        builder.HasOne<CompanyPage>().WithMany().HasForeignKey(v => v.PageId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(v => new { v.PageId, v.Version }).IsUnique().HasDatabaseName("ux_page_versions");
    }
}
