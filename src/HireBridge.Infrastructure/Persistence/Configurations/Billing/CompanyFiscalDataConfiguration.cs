using HireBridge.Domain.Billing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Billing;

public sealed class CompanyFiscalDataConfiguration : IEntityTypeConfiguration<CompanyFiscalData>
{
    public void Configure(EntityTypeBuilder<CompanyFiscalData> builder)
    {
        builder.ToTable("company_fiscal_data", "billing");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).HasColumnName("id");
        builder.Property(x => x.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(x => x.LegalName).HasColumnName("legal_name").IsRequired();
        builder.Property(x => x.Cnpj).HasColumnName("cnpj").IsRequired();
        builder.Property(x => x.FinanceEmail).HasColumnName("finance_email").IsRequired();
        builder.Property(x => x.MunicipalRegistration).HasColumnName("municipal_registration");
        builder.Property(x => x.UpdatedAt).HasColumnName("updated_at").IsRequired();
        builder.HasIndex(x => x.CompanyId).IsUnique().HasDatabaseName("ux_company_fiscal_data_company");
    }
}
