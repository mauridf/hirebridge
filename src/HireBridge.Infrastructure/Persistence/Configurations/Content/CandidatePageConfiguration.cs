using HireBridge.Domain.Content;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Content;

public sealed class CandidatePageConfiguration : IEntityTypeConfiguration<CandidatePage>
{
    public void Configure(EntityTypeBuilder<CandidatePage> builder)
    {
        builder.ToTable("candidate_pages", "content");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id).HasColumnName("id");
        builder.Property(p => p.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(p => p.Slug).HasColumnName("slug").IsRequired();
        builder.Property(p => p.Headline).HasColumnName("headline");
        builder.Property(p => p.About).HasColumnName("about");
        builder.Property(p => p.SectionsJson).HasColumnName("sections").HasColumnType("jsonb").IsRequired();
        builder.Property(p => p.ThemeJson).HasColumnName("theme").HasColumnType("jsonb").IsRequired();
        builder.Property(p => p.SeoJson).HasColumnName("seo").HasColumnType("jsonb").IsRequired();
        builder.Property(p => p.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(p => p.PublishedAt).HasColumnName("published_at");
        builder.Property(p => p.ViewsCount).HasColumnName("views_count").IsRequired();
        builder.Property(p => p.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(p => p.UpdatedAt).HasColumnName("updated_at").IsRequired();

        builder.HasIndex(p => p.UserId).IsUnique().HasDatabaseName("ux_candidate_pages_user");
        builder.HasIndex(p => p.Slug).IsUnique().HasDatabaseName("ux_candidate_pages_slug");
        builder.Ignore(p => p.DomainEvents);
    }
}
