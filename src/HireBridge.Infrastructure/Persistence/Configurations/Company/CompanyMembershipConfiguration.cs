using HireBridge.Domain.Companies;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Company;

public sealed class CompanyMembershipConfiguration : IEntityTypeConfiguration<CompanyMembership>
{
    public void Configure(EntityTypeBuilder<CompanyMembership> builder)
    {
        builder.ToTable("company_memberships", "company");
        builder.HasKey(m => m.Id);

        builder.Property(m => m.Id).HasColumnName("id");
        builder.Property(m => m.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(m => m.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(m => m.Role).HasColumnName("role").HasConversion<string>().IsRequired();
        builder.Property(m => m.Status).HasColumnName("status").IsRequired();
        builder.Property(m => m.InvitedBy).HasColumnName("invited_by");
        builder.Property(m => m.CreatedAt).HasColumnName("created_at").IsRequired();
        builder.Property(m => m.UpdatedAt).HasColumnName("updated_at").IsRequired();

        builder.HasOne<HireBridge.Domain.Companies.Company>().WithMany()
            .HasForeignKey(m => m.CompanyId).OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(m => new { m.UserId, m.CompanyId }).IsUnique()
            .HasDatabaseName("ux_memberships_user_company");
        builder.HasIndex(m => m.CompanyId).HasDatabaseName("ix_memberships_company")
            .HasFilter("status = 'active'");
        builder.HasIndex(m => m.UserId).HasDatabaseName("ix_memberships_user")
            .HasFilter("status = 'active'");
    }
}
