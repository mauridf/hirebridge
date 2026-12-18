using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;

namespace HireBridge.Application.Companies.Abstractions;

public interface IMembershipService
{
    Task<CompanyMembership?> GetActiveAsync(Guid userId, Guid companyId, CancellationToken ct = default);
    Task EnsureRoleAsync(Guid userId, Guid companyId, CompanyRole minimumRole, CancellationToken ct = default);
}
