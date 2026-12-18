using System.Linq.Expressions;
using System.Reflection;
using HireBridge.Application.Common;
using HireBridge.Domain.Identity;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence;

public sealed class HireBridgeDbContext(
    DbContextOptions<HireBridgeDbContext> options,
    ITenantContextAccessor? tenantAccessor = null)
    : DbContext(options)
{
    private readonly ITenantContextAccessor? _tenantAccessor = tenantAccessor;

    public DbSet<User> Users => Set<User>();
    public DbSet<Session> Sessions => Set<Session>();
    public DbSet<EmailToken> EmailTokens => Set<EmailToken>();
    public DbSet<Consent> Consents => Set<Consent>();
    public DbSet<LoginAttempt> LoginAttempts => Set<LoginAttempt>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(HireBridgeDbContext).Assembly);

        // Query filter global para entidades tenant (ITenantEntity).
        // SuperAdmin ignora o filtro (acesso cross-tenant auditado).
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            if (!typeof(ITenantEntity).IsAssignableFrom(entityType.ClrType))
                continue;

            var method = typeof(HireBridgeDbContext)
                .GetMethod(nameof(ApplyTenantFilter), BindingFlags.NonPublic | BindingFlags.Instance)!
                .MakeGenericMethod(entityType.ClrType);
            method.Invoke(this, [modelBuilder]);
        }

        base.OnModelCreating(modelBuilder);
    }

    private void ApplyTenantFilter<TEntity>(ModelBuilder modelBuilder)
        where TEntity : class, ITenantEntity
    {
        Expression<Func<TEntity, bool>> filter = e =>
            _tenantAccessor == null
            || _tenantAccessor.Current.IsSuperAdmin
            || e.CompanyId == _tenantAccessor.Current.CompanyId;

        modelBuilder.Entity<TEntity>().HasQueryFilter(filter);
    }
}
