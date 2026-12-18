using HireBridge.Domain.Content;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Content;

public sealed class CompanyPageConfiguration : IEntityTypeConfiguration<CompanyPage>
{
    public void Configure(EntityTypeBuilder<CompanyPage> builder)
    {
        builder.ToTable("company_pages", "content");
        builder.HasKey(p => p.Id);

        builder.Property(p => p.Id).HasColumnName("id");
        builder.Property(p => p.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(p => p.Slug).HasColumnName("slug").IsRequired();
        builder.Property(p => p.Headline).HasColumnName("headline");
        builder.Property(p => p.Subheadline).HasColumnName("subheadline");
        builder.Property(p => p.About).HasColumnName("about");
        builder.Property(p => p.Culture).HasColumnName("culture");
        builder.Property(p => p.BenefitsJson).HasColumnName("benefits").HasColumnType("jsonb").IsRequired();
        builder.Property(p => p.SectionsJson).HasColumnName("sections").HasColumnType("jsonb").IsRequired();
        builder.Property(p => p.ThemeJson).HasColumnName("theme").HasColumnType("jsonb").IsRequired();
        builder.Property(p => p.SeoJson).HasColumnName("seo").HasColumnType("jsonb").IsRequired();
        builder.Property(p => p.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(p => p.CustomDomain).HasColumnName("custom_domain");
        builder.Property(p => p.DomainVerifiedAt).HasColumnName("domain_verified_at");
        builder.Property(p => p.PublishedAt).HasColumnName("published_at");
        builder.Property(p => p.ViewsCount).HasColumnName("views_count").IsRequired();
        builder.Property(p => p.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(p => p.UpdatedAt).HasColumnName("updated_at").IsRequired();

        builder.HasIndex(p => p.CompanyId).IsUnique().HasDatabaseName("ux_company_pages_company");
        builder.HasIndex(p => p.Slug).IsUnique().HasDatabaseName("ux_company_pages_slug");
        builder.HasIndex(p => p.CustomDomain).IsUnique().HasDatabaseName("ux_company_pages_domain");

        builder.Ignore(p => p.DomainEvents);
    }
}
