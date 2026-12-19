using HireBridge.Domain.Ats;

namespace HireBridge.Application.Ats.Abstractions;

public interface IInterviewRepository
{
    Task<Interview?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<Interview>> ListByApplicationAsync(Guid applicationId, CancellationToken ct = default);
    Task<IReadOnlyList<Interview>> ListByCompanyAsync(Guid companyId, DateTime? from, DateTime? to, CancellationToken ct = default);
    Task<IReadOnlyList<Interview>> ListByCandidateAsync(Guid candidateId, CancellationToken ct = default);
    Task AddAsync(Interview interview, CancellationToken ct = default);
}

public interface IOfferRepository
{
    Task<Offer?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<Offer>> ListByApplicationAsync(Guid applicationId, CancellationToken ct = default);
    Task<IReadOnlyList<Offer>> ListByCandidateAsync(Guid candidateId, CancellationToken ct = default);
    Task AddAsync(Offer offer, CancellationToken ct = default);
}
