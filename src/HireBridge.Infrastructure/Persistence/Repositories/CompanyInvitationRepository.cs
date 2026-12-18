using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Companies;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class CompanyInvitationRepository(HireBridgeDbContext db) : ICompanyInvitationRepository
{
    public Task<CompanyInvitation?> GetByTokenHashAsync(string tokenHash, CancellationToken ct = default)
        => db.CompanyInvitations.FirstOrDefaultAsync(i => i.TokenHash == tokenHash, ct);

    public async Task<IReadOnlyList<CompanyInvitation>> ListByCompanyAsync(Guid companyId, CancellationToken ct = default)
        => await db.CompanyInvitations.Where(i => i.CompanyId == companyId).OrderByDescending(i => i.CreatedAt).ToListAsync(ct);

    public async Task AddAsync(CompanyInvitation invitation, CancellationToken ct = default)
        => await db.CompanyInvitations.AddAsync(invitation, ct);

    public void Remove(CompanyInvitation invitation) => db.CompanyInvitations.Remove(invitation);
}
