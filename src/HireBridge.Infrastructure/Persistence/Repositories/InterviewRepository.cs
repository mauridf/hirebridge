using HireBridge.Application.Ats.Abstractions;
using HireBridge.Domain.Ats;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class InterviewRepository(HireBridgeDbContext db) : IInterviewRepository
{
    public Task<Interview?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => db.Interviews.FirstOrDefaultAsync(i => i.Id == id, ct);

    public async Task<IReadOnlyList<Interview>> ListByApplicationAsync(Guid applicationId, CancellationToken ct = default)
        => await db.Interviews.Where(i => i.ApplicationId == applicationId).OrderByDescending(i => i.ScheduledAt).ToListAsync(ct);

    public async Task<IReadOnlyList<Interview>> ListByCompanyAsync(Guid companyId, DateTime? from, DateTime? to, CancellationToken ct = default)
    {
        var q = db.Interviews.Where(i => i.CompanyId == companyId);
        if (from.HasValue) q = q.Where(i => i.ScheduledAt >= from);
        if (to.HasValue) q = q.Where(i => i.ScheduledAt <= to);
        return await q.OrderBy(i => i.ScheduledAt).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<Interview>> ListByCandidateAsync(Guid candidateId, CancellationToken ct = default)
        => await db.Interviews
            .Where(i => db.Applications.Any(a => a.Id == i.ApplicationId && a.CandidateId == candidateId))
            .OrderByDescending(i => i.ScheduledAt)
            .ToListAsync(ct);

    public async Task AddAsync(Interview interview, CancellationToken ct = default)
        => await db.Interviews.AddAsync(interview, ct);
}
