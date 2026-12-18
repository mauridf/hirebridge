using HireBridge.Domain.Companies;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Company;

public sealed class CompanyAddressConfiguration : IEntityTypeConfiguration<CompanyAddress>
{
    public void Configure(EntityTypeBuilder<CompanyAddress> builder)
    {
        builder.ToTable("company_addresses", "company");
        builder.HasKey(a => a.Id);

        builder.Property(a => a.Id).HasColumnName("id");
        builder.Property(a => a.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(a => a.Label).HasColumnName("label").IsRequired();
        builder.Property(a => a.Zipcode).HasColumnName("zipcode").IsRequired();
        builder.Property(a => a.Street).HasColumnName("street").IsRequired();
        builder.Property(a => a.Number).HasColumnName("number");
        builder.Property(a => a.Complement).HasColumnName("complement");
        builder.Property(a => a.District).HasColumnName("district");
        builder.Property(a => a.City).HasColumnName("city").IsRequired();
        builder.Property(a => a.State).HasColumnName("state").IsRequired();
        builder.Property(a => a.Country).HasColumnName("country").IsRequired();
        builder.Property(a => a.Latitude).HasColumnName("latitude").HasColumnType("numeric(9,6)");
        builder.Property(a => a.Longitude).HasColumnName("longitude").HasColumnType("numeric(9,6)");
        builder.Property(a => a.GeocodedAt).HasColumnName("geocoded_at");
        builder.Property(a => a.IsPrimary).HasColumnName("is_primary").HasDefaultValue(false);
        builder.Property(a => a.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(a => a.UpdatedAt).HasColumnName("updated_at").IsRequired();

        builder.HasOne<HireBridge.Domain.Companies.Company>().WithMany()
            .HasForeignKey(a => a.CompanyId).OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(a => a.CompanyId).HasDatabaseName("ix_company_addresses_company");
        builder.HasIndex(a => a.CompanyId).IsUnique().HasDatabaseName("ux_company_addresses_primary")
            .HasFilter("is_primary = true");
    }
}
