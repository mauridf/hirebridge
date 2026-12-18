using HireBridge.Domain.Companies;

namespace HireBridge.Application.Companies.Abstractions;

public interface ICompanyRepository
{
    Task<HireBridge.Domain.Companies.Company?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<HireBridge.Domain.Companies.Company?> GetBySlugAsync(string slug, CancellationToken ct = default);
    Task<bool> SlugExistsAsync(string slug, CancellationToken ct = default);
    Task<bool> CnpjExistsAsync(string cnpj, CancellationToken ct = default);
    Task AddAsync(HireBridge.Domain.Companies.Company company, CancellationToken ct = default);
    Task<IReadOnlyList<HireBridge.Domain.Companies.Company>> ListByUserAsync(Guid userId, CancellationToken ct = default);
}

public interface ICompanyAddressRepository
{
    Task<IReadOnlyList<CompanyAddress>> ListByCompanyAsync(Guid companyId, CancellationToken ct = default);
    Task<CompanyAddress?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task AddAsync(CompanyAddress address, CancellationToken ct = default);
    void Remove(CompanyAddress address);
}

public interface ICompanyMembershipRepository
{
    Task<CompanyMembership?> GetAsync(Guid userId, Guid companyId, CancellationToken ct = default);
    Task<IReadOnlyList<CompanyMembership>> ListByUserAsync(Guid userId, CancellationToken ct = default);
    Task<IReadOnlyList<CompanyMembership>> ListByCompanyAsync(Guid companyId, CancellationToken ct = default);
    Task AddAsync(CompanyMembership membership, CancellationToken ct = default);
    void Remove(CompanyMembership membership);
}

public interface ICompanyInvitationRepository
{
    Task<CompanyInvitation?> GetByTokenHashAsync(string tokenHash, CancellationToken ct = default);
    Task<IReadOnlyList<CompanyInvitation>> ListByCompanyAsync(Guid companyId, CancellationToken ct = default);
    Task AddAsync(CompanyInvitation invitation, CancellationToken ct = default);
    void Remove(CompanyInvitation invitation);
}
