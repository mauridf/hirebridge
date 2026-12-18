using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Companies;

public sealed class MembershipService(HireBridgeDbContext db) : IMembershipService
{
    public Task<CompanyMembership?> GetActiveAsync(Guid userId, Guid companyId, CancellationToken ct = default)
        => db.CompanyMemberships
            .FirstOrDefaultAsync(m => m.UserId == userId && m.CompanyId == companyId && m.Status == "active", ct);

    public async Task EnsureRoleAsync(Guid userId, Guid companyId, CompanyRole minimumRole, CancellationToken ct = default)
    {
        var membership = await GetActiveAsync(userId, companyId, ct);
        if (membership is null)
            throw new UnauthorizedAccessException("TENANT_FORBIDDEN");

        // Hierarquia: Owner (0) > Admin (1) > Recruiter (2) > Viewer (3)
        if ((int)membership.Role > (int)minimumRole)
            throw new UnauthorizedAccessException("FORBIDDEN");
    }
}
