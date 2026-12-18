using HireBridge.Application.Ats.Abstractions;
using Applications = HireBridge.Domain.Ats.Application;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class ApplicationRepository(HireBridgeDbContext db) : IApplicationRepository
{
    public Task<Applications?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => db.Applications.FirstOrDefaultAsync(a => a.Id == id, ct);

    public Task<Applications?> GetByIdForCompanyAsync(Guid id, Guid companyId, CancellationToken ct = default)
        => db.Applications.FirstOrDefaultAsync(a => a.Id == id && a.CompanyId == companyId, ct);

    public Task<Applications?> GetByIdForCandidateAsync(Guid id, Guid candidateId, CancellationToken ct = default)
        => db.Applications.FirstOrDefaultAsync(a => a.Id == id && a.CandidateId == candidateId, ct);

    public Task<bool> ExistsAsync(Guid jobId, Guid candidateId, CancellationToken ct = default)
        => db.Applications.AnyAsync(a => a.JobId == jobId && a.CandidateId == candidateId, ct);

    public async Task AddAsync(Applications application, CancellationToken ct = default)
        => await db.Applications.AddAsync(application, ct);

    public async Task<IReadOnlyList<Applications>> ListByJobAsync(Guid jobId, string? status, Guid? stageId, CancellationToken ct = default)
    {
        var q = db.Applications.Where(a => a.JobId == jobId);
        if (!string.IsNullOrWhiteSpace(status))
            q = q.Where(a => a.Status.ToString() == status);
        if (stageId.HasValue)
            q = q.Where(a => a.StageId == stageId);
        return await q.OrderByDescending(a => a.AppliedAt).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Applications>> ListByCandidateAsync(Guid candidateId, CancellationToken ct = default)
        => await db.Applications.Where(a => a.CandidateId == candidateId).OrderByDescending(a => a.AppliedAt).ToListAsync(ct);

    public Task<int> CountByJobAsync(Guid jobId, CancellationToken ct = default)
        => db.Applications.CountAsync(a => a.JobId == jobId, ct);
}
