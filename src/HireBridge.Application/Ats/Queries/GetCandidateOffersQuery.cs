using HireBridge.Application.Ats.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Ats.Queries;

public sealed record GetCandidateOffersQuery(Guid UserId) : IRequest<Result<IReadOnlyList<OfferListItem>>>;

public sealed record OfferListItem(Guid Id, Guid ApplicationId, string Title, int SalaryCents, string Currency,
    string ContractType, DateOnly? StartDate, DateTime ExpiresAt, string Status, DateTime? SentAt);

public sealed class GetCandidateOffersHandler(IOfferRepository offers)
    : IRequestHandler<GetCandidateOffersQuery, Result<IReadOnlyList<OfferListItem>>>
{
    public async Task<Result<IReadOnlyList<OfferListItem>>> Handle(GetCandidateOffersQuery query, CancellationToken ct)
    {
        var list = await offers.ListByCandidateAsync(query.UserId, ct);
        return Result.Success<IReadOnlyList<OfferListItem>>(list.Select(o => new OfferListItem(
            o.Id, o.ApplicationId, o.Title, o.SalaryCents, o.Currency, o.ContractType,
            o.StartDate, o.ExpiresAt, o.Status.ToString().ToLowerInvariant(), o.SentAt)).ToList());
    }
}
