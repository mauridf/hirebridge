using HireBridge.Domain.Companies;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Company;

public sealed class CompanyFollowConfiguration : IEntityTypeConfiguration<CompanyFollow>
{
    public void Configure(EntityTypeBuilder<CompanyFollow> builder)
    {
        builder.ToTable("company_follows", "company");
        builder.HasKey(f => new { f.UserId, f.CompanyId });

        builder.Property(f => f.UserId).HasColumnName("user_id");
        builder.Property(f => f.CompanyId).HasColumnName("company_id");
        builder.Property(f => f.CreatedAt).HasColumnName("created_at").IsRequired();

        builder.HasOne<HireBridge.Domain.Companies.Company>().WithMany()
            .HasForeignKey(f => f.CompanyId).OnDelete(DeleteBehavior.Cascade);
    }
}
