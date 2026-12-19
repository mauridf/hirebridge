using Applications = HireBridge.Domain.Ats.Application;
using HireBridge.Domain.Ats;

namespace HireBridge.Application.Ats.Abstractions;

public interface IApplicationRepository
{
    Task<Applications?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<Applications?> GetByIdForCompanyAsync(Guid id, Guid companyId, CancellationToken ct = default);
    Task<Applications?> GetByIdForCandidateAsync(Guid id, Guid candidateId, CancellationToken ct = default);
    Task<bool> ExistsAsync(Guid jobId, Guid candidateId, CancellationToken ct = default);
    Task AddAsync(Applications application, CancellationToken ct = default);
    Task<IReadOnlyList<Applications>> ListByJobAsync(Guid jobId, string? status, Guid? stageId, CancellationToken ct = default);
    Task<IReadOnlyList<Applications>> ListByCandidateAsync(Guid candidateId, CancellationToken ct = default);
    Task<int> CountByJobAsync(Guid jobId, CancellationToken ct = default);
}

public interface ITalentPoolRepository
{
    Task<TalentPoolEntry?> GetAsync(Guid companyId, Guid candidateId, CancellationToken ct = default);
    Task AddAsync(TalentPoolEntry entry, CancellationToken ct = default);
    Task<IReadOnlyList<TalentPoolEntry>> ListByCompanyAsync(Guid companyId, string? q, CancellationToken ct = default);
}
