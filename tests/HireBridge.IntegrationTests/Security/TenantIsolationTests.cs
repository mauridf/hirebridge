using FluentAssertions;
using HireBridge.Domain.Identity;
using HireBridge.Infrastructure.Persistence;
using HireBridge.IntegrationTests.Fixtures;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace HireBridge.IntegrationTests.Security;

[Collection("Postgres")]
public sealed class TenantIsolationTests(PostgresFixture fixture)
{
    private HireBridgeDbContext CreateContext(string? userId, string? companyId, bool isSuperAdmin)
    {
        var accessor = new TestTenantContextAccessor(userId, companyId, isSuperAdmin);
        var options = new DbContextOptionsBuilder<HireBridgeDbContext>()
            .UseNpgsql(fixture.ConnectionString)
            .Options;
        return new HireBridgeDbContext(options, accessor);
    }

    [Fact]
    public async Task Rls_UserCannotSeeOtherUsers()
    {
        await using var db = CreateContext(null, null, isSuperAdmin: true);
        await db.Database.EnsureCreatedAsync();

        var userA = User.CreateCandidate("Ana", $"ana-{Guid.NewGuid()}@example.com", "hash", null);
        var userB = User.CreateCandidate("Diego", $"diego-{Guid.NewGuid()}@example.com", "hash", null);
        await db.Users.AddRangeAsync(userA, userB);
        await db.SaveChangesAsync();

        // Contexto como userA (não superadmin)
        await using var dbA = CreateContext(userA.Id.ToString(), null, isSuperAdmin: false);
        var visible = await dbA.Users.ToListAsync();
        visible.Should().OnlyContain(u => u.Id == userA.Id);
    }

    [Fact]
    public async Task Rls_SuperAdminSeesAllUsers()
    {
        await using var db = CreateContext(null, null, isSuperAdmin: true);
        await db.Database.EnsureCreatedAsync();

        var userA = User.CreateCandidate("Ana", $"ana-{Guid.NewGuid()}@example.com", "hash", null);
        await db.Users.AddAsync(userA);
        await db.SaveChangesAsync();

        var visible = await db.Users.ToListAsync();
        visible.Should().Contain(u => u.Id == userA.Id);
    }
}

/// <summary>
/// Acessor de tenant para testes (sem DI).
/// </summary>
internal sealed class TestTenantContextAccessor : HireBridge.Application.Common.ITenantContextAccessor
{
    private readonly HireBridge.Application.Common.TenantContext _context;

    public TestTenantContextAccessor(string? userId, string? companyId, bool isSuperAdmin)
    {
        _context = new HireBridge.Application.Common.TenantContext
        {
            UserId = Guid.TryParse(userId, out var u) ? u : null,
            CompanyId = Guid.TryParse(companyId, out var c) ? c : null,
            IsSuperAdmin = isSuperAdmin
        };
    }

    public HireBridge.Application.Common.ITenantContext Current => _context;
    public void Set(HireBridge.Application.Common.TenantContext context) { }
}
