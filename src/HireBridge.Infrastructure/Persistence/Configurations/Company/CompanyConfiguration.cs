using HireBridge.Domain.Companies;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Company;

public sealed class CompanyConfiguration : IEntityTypeConfiguration<HireBridge.Domain.Companies.Company>
{
    public void Configure(EntityTypeBuilder<HireBridge.Domain.Companies.Company> builder)
    {
        builder.ToTable("companies", "company");
        builder.HasKey(c => c.Id);

        builder.Property(c => c.Id).HasColumnName("id");
        builder.Property(c => c.LegalName).HasColumnName("legal_name").IsRequired();
        builder.Property(c => c.TradeName).HasColumnName("trade_name").IsRequired();
        builder.Property(c => c.Slug).HasColumnName("slug").IsRequired();
        builder.Property(c => c.Cnpj).HasColumnName("cnpj");
        builder.Property(c => c.Segment).HasColumnName("segment");
        builder.Property(c => c.Size).HasColumnName("size");
        builder.Property(c => c.Description).HasColumnName("description");
        builder.Property(c => c.Culture).HasColumnName("culture");
        builder.Property(c => c.FoundedYear).HasColumnName("founded_year");
        builder.Property(c => c.Website).HasColumnName("website");
        builder.Property(c => c.Email).HasColumnName("email").HasColumnType("citext");
        builder.Property(c => c.PhoneE164).HasColumnName("phone_e164");
        builder.Property(c => c.LinkedinUrl).HasColumnName("linkedin_url");
        builder.Property(c => c.InstagramUrl).HasColumnName("instagram_url");
        builder.Property(c => c.LogoUrl).HasColumnName("logo_url");
        builder.Property(c => c.CoverUrl).HasColumnName("cover_url");
        builder.Property(c => c.PrimaryColor).HasColumnName("primary_color");
        builder.Property(c => c.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(c => c.VerifiedAt).HasColumnName("verified_at");
        builder.Property(c => c.CreatedBy).HasColumnName("created_by");
        builder.Property(c => c.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(c => c.UpdatedAt).HasColumnName("updated_at").IsRequired();
        builder.Property(c => c.DeletedAt).HasColumnName("deleted_at");

        builder.HasIndex(c => c.Slug).IsUnique().HasDatabaseName("ux_companies_slug");
        builder.HasIndex(c => c.Cnpj).IsUnique().HasDatabaseName("ux_companies_cnpj");
        builder.HasIndex(c => c.Status).HasDatabaseName("ix_companies_status").HasFilter("deleted_at IS NULL");
        builder.HasIndex(c => c.Segment).HasDatabaseName("ix_companies_segment");

        builder.Ignore(c => c.DomainEvents);
    }
}
