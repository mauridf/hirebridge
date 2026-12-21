using HireBridge.Domain.Billing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HireBridge.Infrastructure.Persistence.Configurations.Billing;

public sealed class CouponConfiguration : IEntityTypeConfiguration<Coupon>
{
    public void Configure(EntityTypeBuilder<Coupon> builder)
    {
        builder.ToTable("coupons", "billing");
        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).HasColumnName("id");
        builder.Property(c => c.Code).HasColumnName("code").IsRequired();
        builder.Property(c => c.DiscountType).HasColumnName("discount_type").IsRequired();
        builder.Property(c => c.DiscountValue).HasColumnName("discount_value").IsRequired();
        builder.Property(c => c.MaxRedemptions).HasColumnName("max_redemptions");
        builder.Property(c => c.Redemptions).HasColumnName("redemptions").IsRequired();
        builder.Property(c => c.ValidFrom).HasColumnName("valid_from");
        builder.Property(c => c.ValidUntil).HasColumnName("valid_until");
        builder.Property(c => c.IsActive).HasColumnName("is_active").IsRequired();
        builder.HasIndex(c => c.Code).IsUnique().HasDatabaseName("ux_coupons_code");
    }
}
