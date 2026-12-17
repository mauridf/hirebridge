using System.Reflection.Emit;
using HireBridge.Domain.Identity;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence;

/// <summary>
/// DbContext principal. As configurações de todas as entidades ficam em
/// Persistence/Configurations (aplicadas via ApplyConfigurationsFromAssembly).
/// RLS e query filters de tenant serão adicionados na E07.
/// </summary>
public sealed class HireBridgeDbContext(DbContextOptions<HireBridgeDbContext> options)
    : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Session> Sessions => Set<Session>();
    public DbSet<EmailToken> EmailTokens => Set<EmailToken>();
    public DbSet<Consent> Consents => Set<Consent>();
    public DbSet<LoginAttempt> LoginAttempts => Set<LoginAttempt>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(HireBridgeDbContext).Assembly);
        base.OnModelCreating(modelBuilder);
    }
}
