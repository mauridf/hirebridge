using HireBridge.Application.Jobs.Queries;
using HireBridge.Domain.Jobs;

namespace HireBridge.Application.Jobs.Abstractions;

public interface IJobRepository
{
    Task<Job?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<Job?> GetByIdWithDetailsAsync(Guid id, CancellationToken ct = default);
    Task<bool> SlugExistsAsync(Guid companyId, string slug, CancellationToken ct = default);
    Task AddAsync(Job job, CancellationToken ct = default);
    Task<IReadOnlyList<Job>> ListByCompanyAsync(Guid companyId, string? status, string? q, int page, int pageSize, string sort, CancellationToken ct = default);
    Task<int> CountByCompanyAsync(Guid companyId, string? status, string? q, CancellationToken ct = default);

    Task<IReadOnlyList<HireBridge.Domain.Jobs.Job>> ListPublishedByCompanyAsync(Guid companyId, CancellationToken ct = default);
    Task<PagedPublicJobs> SearchPublicAsync(PublicJobFilters filters, CancellationToken ct = default);
    Task<HireBridge.Domain.Jobs.Job?> GetBySlugAsync(string slug, CancellationToken ct = default);
    Task<IReadOnlyList<HireBridge.Domain.Jobs.Job>> ListPublishedAllAsync(CancellationToken ct = default);
}

public interface ISkillRepository
{
    Task<IReadOnlyList<Skill>> SearchAsync(string? q, CancellationToken ct = default);
    Task<Skill?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task AddAsync(Skill skill, CancellationToken ct = default);
    Task<bool> SlugExistsAsync(string slug, CancellationToken ct = default);
}
