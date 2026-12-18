using HireBridge.Domain.Content;

namespace HireBridge.Application.Content.Abstractions;

public interface ICompanyPageRepository
{
    Task<CompanyPage?> GetByCompanyAsync(Guid companyId, CancellationToken ct = default);
    Task<CompanyPage?> GetBySlugAsync(string slug, CancellationToken ct = default);
    Task AddAsync(CompanyPage page, CancellationToken ct = default);
    Task<int> NextVersionAsync(Guid pageId, CancellationToken ct = default);
    Task AddVersionAsync(PageVersion version, CancellationToken ct = default);
    Task<IReadOnlyList<PageVersion>> ListVersionsAsync(Guid pageId, CancellationToken ct = default);
}

public interface ICandidatePageRepository
{
    Task<CandidatePage?> GetByUserAsync(Guid userId, CancellationToken ct = default);
    Task<CandidatePage?> GetBySlugAsync(string slug, CancellationToken ct = default);
    Task AddAsync(CandidatePage page, CancellationToken ct = default);
}
