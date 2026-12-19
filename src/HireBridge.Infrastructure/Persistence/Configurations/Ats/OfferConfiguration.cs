using HireBridge.Domain.Ats;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Ats;

public sealed class OfferConfiguration : IEntityTypeConfiguration<Offer>
{
    public void Configure(EntityTypeBuilder<Offer> builder)
    {
        builder.ToTable("offers", "ats");
        builder.HasKey(o => o.Id);

        builder.Property(o => o.Id).HasColumnName("id");
        builder.Property(o => o.ApplicationId).HasColumnName("application_id").IsRequired();
        builder.Property(o => o.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(o => o.Title).HasColumnName("title").IsRequired();
        builder.Property(o => o.SalaryCents).HasColumnName("salary_cents").IsRequired();
        builder.Property(o => o.Currency).HasColumnName("currency").IsRequired();
        builder.Property(o => o.ContractType).HasColumnName("contract_type").IsRequired();
        builder.Property(o => o.BenefitsJson).HasColumnName("benefits").HasColumnType("jsonb").IsRequired();
        builder.Property(o => o.StartDate).HasColumnName("start_date");
        builder.Property(o => o.ExpiresAt).HasColumnName("expires_at").IsRequired();
        builder.Property(o => o.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(o => o.SentAt).HasColumnName("sent_at");
        builder.Property(o => o.RespondedAt).HasColumnName("responded_at");
        builder.Property(o => o.ResponseIp).HasColumnName("response_ip").HasColumnType("inet")
            .HasConversion(IpAddressValueConverter.Instance);
        builder.Property(o => o.ResponseHash).HasColumnName("response_hash");
        builder.Property(o => o.CreatedBy).HasColumnName("created_by").IsRequired();
        builder.Property(o => o.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(o => o.UpdatedAt).HasColumnName("updated_at").IsRequired();

        builder.HasIndex(o => o.ApplicationId).HasDatabaseName("ix_offers_application");
        builder.HasIndex(o => o.ExpiresAt).HasDatabaseName("ix_offers_expires").HasFilter("status = 'Sent'");
        builder.Ignore(o => o.DomainEvents);
    }
}
