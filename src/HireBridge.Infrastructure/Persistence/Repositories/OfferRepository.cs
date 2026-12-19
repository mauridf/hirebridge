using HireBridge.Application.Ats.Abstractions;
using HireBridge.Domain.Ats;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Persistence.Repositories;

public sealed class OfferRepository(HireBridgeDbContext db) : IOfferRepository
{
    public Task<Offer?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => db.Offers.FirstOrDefaultAsync(o => o.Id == id, ct);

    public async Task<IReadOnlyList<Offer>> ListByApplicationAsync(Guid applicationId, CancellationToken ct = default)
        => await db.Offers.Where(o => o.ApplicationId == applicationId).OrderByDescending(o => o.CreatedAt).ToListAsync(ct);

    public async Task<IReadOnlyList<Offer>> ListByCandidateAsync(Guid candidateId, CancellationToken ct = default)
        => await db.Offers
            .Where(o => db.Applications.Any(a => a.Id == o.ApplicationId && a.CandidateId == candidateId))
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(ct);

    public async Task AddAsync(Offer offer, CancellationToken ct = default)
        => await db.Offers.AddAsync(offer, ct);
}
