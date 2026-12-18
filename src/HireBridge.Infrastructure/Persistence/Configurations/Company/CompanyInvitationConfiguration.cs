using HireBridge.Domain.Companies;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Company;

public sealed class CompanyInvitationConfiguration : IEntityTypeConfiguration<CompanyInvitation>
{
    public void Configure(EntityTypeBuilder<CompanyInvitation> builder)
    {
        builder.ToTable("company_invitations", "company");
        builder.HasKey(i => i.Id);

        builder.Property(i => i.Id).HasColumnName("id");
        builder.Property(i => i.CompanyId).HasColumnName("company_id").IsRequired();
        builder.Property(i => i.Email).HasColumnName("email").HasColumnType("citext").IsRequired();
        builder.Property(i => i.Role).HasColumnName("role").HasConversion<string>().IsRequired();
        builder.Property(i => i.TokenHash).HasColumnName("token_hash").IsRequired();
        builder.Property(i => i.InvitedBy).HasColumnName("invited_by").IsRequired();
        builder.Property(i => i.ExpiresAt).HasColumnName("expires_at").IsRequired();
        builder.Property(i => i.AcceptedAt).HasColumnName("accepted_at");
        builder.Property(i => i.Status).HasColumnName("status").HasConversion<string>().IsRequired();
        builder.Property(i => i.CreatedAt).HasColumnName("created_at").IsRequired();

        builder.HasOne<HireBridge.Domain.Companies.Company>().WithMany()
            .HasForeignKey(i => i.CompanyId).OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(i => new { i.CompanyId, i.Email }).IsUnique()
            .HasDatabaseName("ux_invitations_pending")
            .HasFilter("status = 'Pending'");
        builder.HasIndex(i => i.TokenHash).HasDatabaseName("ix_invitations_token");
    }
}
